import { Router } from 'express'
import { randomInt } from 'node:crypto'
import mongoose from 'mongoose'
import AccountRecord from '../models/AccountRecord.js'
import requireAuth from '../middleware/requireAuth.js'

const router = Router()
router.use(requireAuth)

function serialize(record) {
  return { ...record, id: record._id.toString(), _id: undefined, ownerId: undefined }
}

function validText(value, minimum, maximum) {
  return typeof value === 'string' && value.trim().length >= minimum && value.trim().length <= maximum
}

router.get('/beneficiaries', async (request, response, next) => {
  try {
    const records = await AccountRecord.find({
      ownerId: request.userId,
      recordType: 'beneficiary',
    }).sort({ createdAt: -1 }).lean()
    return response.json(records.map(serialize))
  } catch (error) {
    return next(error)
  }
})

router.post('/beneficiaries', async (request, response, next) => {
  try {
    const { name, nickname = '', bankName } = request.body
    if (!validText(name, 2, 80) || !validText(bankName, 2, 80) || typeof nickname !== 'string' || nickname.length > 50) {
      return response.status(400).json({ message: 'Enter a name and bank, and keep the optional nickname under 50 characters.' })
    }

    const record = await AccountRecord.create({
      recordType: 'beneficiary',
      ownerId: request.userId,
      name: name.trim(),
      nickname: nickname.trim(),
      bankName: bankName.trim(),
    })
    return response.status(201).json(serialize(record.toObject()))
  } catch (error) {
    return next(error)
  }
})

router.patch('/beneficiaries/:id', async (request, response, next) => {
  try {
    const { name, nickname = '', bankName } = request.body
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ message: 'Beneficiary not found.' })
    }
    if (!validText(name, 2, 80) || !validText(bankName, 2, 80) || typeof nickname !== 'string' || nickname.length > 50) {
      return response.status(400).json({ message: 'Enter a name and bank, and keep the optional nickname under 50 characters.' })
    }

    const record = await AccountRecord.findOneAndUpdate(
      { _id: request.params.id, ownerId: request.userId, recordType: 'beneficiary' },
      { name: name.trim(), nickname: nickname.trim(), bankName: bankName.trim() },
      { new: true, runValidators: true },
    ).lean()
    if (!record) return response.status(404).json({ message: 'Beneficiary not found.' })
    return response.json(serialize(record))
  } catch (error) {
    return next(error)
  }
})

router.delete('/beneficiaries/:id', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ message: 'Beneficiary not found.' })
    }
    const record = await AccountRecord.findOneAndDelete({
      _id: request.params.id,
      ownerId: request.userId,
      recordType: 'beneficiary',
    })
    if (!record) return response.status(404).json({ message: 'Beneficiary not found.' })
    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

router.get('/loans', async (request, response, next) => {
  try {
    const records = await AccountRecord.find({
      ownerId: request.userId,
      recordType: 'loan',
    }).sort({ createdAt: -1 }).lean()
    return response.json(records.map(serialize))
  } catch (error) {
    return next(error)
  }
})

router.post('/loans', async (request, response, next) => {
  try {
    const { amount, purpose, termMonths, loanType = 'personal' } = request.body
    const numericAmount = Number(amount)
    const numericTerm = Number(termMonths)
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 1000000) {
      return response.status(400).json({ message: 'Loan amount must be between $1 and $1,000,000.' })
    }
    if (!validText(purpose, 3, 200) || !['personal', 'home', 'car'].includes(loanType)
      || ![6, 12, 24, 36, 48, 60, 72, 84, 120, 180, 240, 360].includes(numericTerm)) {
      return response.status(400).json({ message: 'Provide a purpose and choose a loan term.' })
    }

    const record = await AccountRecord.create({
      recordType: 'loan',
      ownerId: request.userId,
      loanType,
      amount: numericAmount,
      purpose: purpose.trim(),
      termMonths: numericTerm,
      status: 'Pending',
    })
    return response.status(201).json(serialize(record.toObject()))
  } catch (error) {
    return next(error)
  }
})

router.get('/accounts', async (request, response, next) => {
  try {
    const records = await AccountRecord.find({
      ownerId: request.userId,
      recordType: 'bankAccount',
    }).sort({ createdAt: -1 }).lean()
    return response.json(records.map(serialize))
  } catch (error) {
    return next(error)
  }
})

router.post('/accounts', async (request, response, next) => {
  try {
    const { accountType, nickname = '' } = request.body
    if (!['current', 'savings'].includes(accountType) || typeof nickname !== 'string' || nickname.trim().length > 50) {
      return response.status(400).json({ message: 'Choose a current or savings account and use a nickname under 50 characters.' })
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const accountNumber = String(randomInt(1000000000, 10000000000))
      try {
        const account = await AccountRecord.create({
          recordType: 'bankAccount',
          ownerId: request.userId,
          accountType,
          nickname: nickname.trim(),
          accountNumber,
          status: 'Active',
        })
        return response.status(201).json(serialize(account.toObject()))
      } catch (error) {
        if (error?.code !== 11000 || !error.keyPattern?.accountNumber) throw error
      }
    }

    return response.status(503).json({ message: 'Could not allocate an account number. Please try again.' })
  } catch (error) {
    return next(error)
  }
})

router.patch('/accounts/:id', async (request, response, next) => {
  try {
    const { accountType, nickname = '' } = request.body
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ message: 'Account not found.' })
    }
    if (!['current', 'savings'].includes(accountType) || typeof nickname !== 'string' || nickname.trim().length > 50) {
      return response.status(400).json({ message: 'Choose a current or savings account and use a nickname under 50 characters.' })
    }

    const account = await AccountRecord.findOneAndUpdate(
      { _id: request.params.id, ownerId: request.userId, recordType: 'bankAccount' },
      { accountType, nickname: nickname.trim() },
      { new: true, runValidators: true },
    ).lean()
    if (!account) return response.status(404).json({ message: 'Account not found.' })
    return response.json(serialize(account))
  } catch (error) {
    return next(error)
  }
})

router.delete('/accounts/:id', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ message: 'Account not found.' })
    }
    const account = await AccountRecord.findOneAndDelete({
      _id: request.params.id,
      ownerId: request.userId,
      recordType: 'bankAccount',
    })
    if (!account) return response.status(404).json({ message: 'Account not found.' })
    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

router.get('/cards', async (request, response, next) => {
  try {
    const records = await AccountRecord.find({
      ownerId: request.userId,
      recordType: { $in: ['creditCard', 'bankCard'] },
    }).sort({ createdAt: -1 }).lean()
    return response.json(records.map(serialize))
  } catch (error) {
    return next(error)
  }
})

router.post('/cards', async (request, response, next) => {
  try {
    const { cardKind, cardType } = request.body
    const validTypes = cardKind === 'debit'
      ? ['Physical', 'Virtual']
      : cardKind === 'credit'
        ? ['Everyday', 'Rewards']
        : []
    if (!validTypes.includes(cardType)) {
      return response.status(400).json({ message: 'Choose a debit or credit card option.' })
    }

    const card = await AccountRecord.create({
      recordType: 'bankCard',
      ownerId: request.userId,
      cardKind,
      cardType,
      status: 'Pending',
    })
    return response.status(201).json(serialize(card.toObject()))
  } catch (error) {
    return next(error)
  }
})

export default router
