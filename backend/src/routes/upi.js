import { randomInt } from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import User from '../models/User.js'
import Transaction from '../models/Transaction.js'
import requireAuth from '../middleware/requireAuth.js'
import { checkMpin } from '../services/mpin.js'

const router = Router()
router.use(requireAuth)

const DEMO_OPENING_BALANCE = 500000
const MAX_PAYMENT = 100000
const UPI_ID_PATTERN = /^[a-z0-9._-]{3,40}@finabank$/

const payLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many payment attempts. Please wait a few minutes and try again.' },
})

class PaymentError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

// Gives older accounts a demo balance and every account a UPI ID.
async function ensureUpiProfile(userId) {
  await User.updateOne({ _id: userId, balance: { $exists: false } }, { $set: { balance: DEMO_OPENING_BALANCE } })
  const user = await User.findById(userId).select('name mobile upiId balance')
  if (!user || user.upiId) return user

  const base = user.mobile || `${user.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'user'}${randomInt(1000, 10000)}`
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const upiId = `${attempt ? `${base}${randomInt(10, 100)}` : base}@finabank`
    try {
      await User.updateOne({ _id: userId, upiId: { $exists: false } }, { $set: { upiId } })
      return User.findById(userId).select('name mobile upiId balance')
    } catch (error) {
      if (error?.code !== 11000) throw error
    }
  }
  throw new Error('Could not allocate a UPI ID.')
}

// Accounts that never opened Pay have no UPI ID yet; resolve them by mobile number.
async function findPayee(upiId) {
  const payee = await User.findOne({ upiId }).select('_id name upiId')
  if (payee) return payee
  const mobile = /^(\d{10})@finabank$/.exec(upiId)?.[1]
  if (!mobile) return null
  const byMobile = await User.findOne({ mobile }).select('_id')
  return byMobile ? ensureUpiProfile(byMobile._id) : null
}

const toView = (transaction, userId) => ({
  id: transaction.id,
  reference: transaction.reference,
  direction: String(transaction.fromUserId) === String(userId) ? 'sent' : 'received',
  counterparty: String(transaction.fromUserId) === String(userId) ? transaction.toName : transaction.fromName,
  counterpartyUpiId: String(transaction.fromUserId) === String(userId) ? transaction.toUpiId : transaction.fromUpiId,
  amount: transaction.amount,
  note: transaction.note,
  status: transaction.status,
  createdAt: transaction.createdAt,
})

router.get('/profile', async (request, response, next) => {
  try {
    const user = await ensureUpiProfile(request.userId)
    if (!user) return response.status(404).json({ message: 'Account not found.' })
    return response.json({ name: user.name, upiId: user.upiId, balance: user.balance })
  } catch (error) {
    return next(error)
  }
})

router.get('/lookup', async (request, response, next) => {
  try {
    const upiId = String(request.query.upiId || '').trim().toLowerCase()
    if (!UPI_ID_PATTERN.test(upiId)) {
      return response.status(400).json({ message: 'Enter a valid Finabank UPI ID, like 9876543210@finabank.' })
    }
    const payee = await findPayee(upiId)
    if (!payee) return response.status(404).json({ message: 'Recipient not found. Use the mobile number or UPI ID of another registered Finabank user.' })
    return response.json({ name: payee.name, upiId: payee.upiId })
  } catch (error) {
    return next(error)
  }
})

router.get('/transactions', async (request, response, next) => {
  try {
    const transactions = await Transaction.find({
      recordType: 'transaction',
      $or: [{ fromUserId: request.userId }, { toUserId: request.userId }],
    }).sort({ createdAt: -1 }).limit(20)
    return response.json(transactions.map((transaction) => toView(transaction, request.userId)))
  } catch (error) {
    return next(error)
  }
})

router.post('/pay', payLimiter, async (request, response, next) => {
  try {
    const { payeeUpiId, amount, note = '', idempotencyKey, mpin } = request.body
    const upiId = String(payeeUpiId || '').trim().toLowerCase()
    const value = Number(amount)
    if (!UPI_ID_PATTERN.test(upiId)) throw new PaymentError(400, 'Enter a valid UPI ID.')
    if (!Number.isFinite(value) || value < 0.01 || value > MAX_PAYMENT || Math.abs(value * 100 - Math.round(value * 100)) > 1e-8) {
      throw new PaymentError(400, `Enter an amount between 0.01 and ${MAX_PAYMENT}, with at most two decimal places.`)
    }
    const cents = Math.round(value * 100)
    if (typeof note !== 'string' || note.length > 80) throw new PaymentError(400, 'Note must be 80 characters or fewer.')
    if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 16 || idempotencyKey.length > 64) {
      throw new PaymentError(400, 'Payment request is invalid. Please try again.')
    }

    const existing = await Transaction.findOne({ fromUserId: request.userId, idempotencyKey })
    if (existing) {
      const payer = await User.findById(request.userId).select('balance')
      return response.json({ transaction: toView(existing, request.userId), balance: payer.balance })
    }

    const payer = await User.findById(request.userId).select('+pinHash +pinFailedAttempts +pinLockedUntil')
    if (!payer) throw new PaymentError(401, 'Your account is no longer available.')
    const mpinFailure = await checkMpin(payer, mpin)
    if (mpinFailure) throw new PaymentError(mpinFailure.status, mpinFailure.message, mpinFailure.code)

    const [payerProfile, payee] = await Promise.all([
      ensureUpiProfile(request.userId),
      findPayee(upiId),
    ])
    if (!payee) throw new PaymentError(404, 'No Finabank account found for this UPI ID.')
    if (String(payee._id) === String(request.userId)) throw new PaymentError(400, 'You cannot send money to yourself.')
    const payeeProfile = await ensureUpiProfile(payee._id)

    // Standalone MongoDB has no multi-document transactions, so steps are ordered and compensated.
    // Inserting the ledger row first claims the idempotency key and blocks concurrent replays.
    let transaction
    try {
      transaction = await Transaction.create({
        reference: `FIN${Date.now()}${randomInt(1000, 10000)}`,
        idempotencyKey,
        fromUserId: payerProfile._id,
        toUserId: payeeProfile._id,
        fromName: payerProfile.name,
        toName: payeeProfile.name,
        fromUpiId: payerProfile.upiId,
        toUpiId: payeeProfile.upiId,
        amount: cents,
        note: note.trim(),
        authMethod: 'pin',
      })
    } catch (error) {
      if (error?.code === 11000) throw new PaymentError(409, 'This payment is already being processed.')
      throw error
    }

    const debited = await User.findOneAndUpdate(
      { _id: request.userId, balance: { $gte: cents } },
      { $inc: { balance: -cents } },
    )
    if (!debited) {
      await Transaction.deleteOne({ _id: transaction._id })
      throw new PaymentError(402, 'Insufficient balance for this payment.')
    }
    try {
      await User.updateOne({ _id: payee._id }, { $inc: { balance: cents } })
    } catch (error) {
      await User.updateOne({ _id: request.userId }, { $inc: { balance: cents } })
      await Transaction.deleteOne({ _id: transaction._id })
      throw error
    }

    const updated = await User.findById(request.userId).select('balance')
    return response.status(201).json({ transaction: toView(transaction, request.userId), balance: updated.balance })
  } catch (error) {
    if (error instanceof PaymentError) {
      return response.status(error.status).json({ code: error.code, message: error.message })
    }
    return next(error)
  }
})

export default router
