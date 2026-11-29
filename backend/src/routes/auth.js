import { createHash, randomBytes } from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import requireAuth from '../middleware/requireAuth.js'
import { isEmailConfigured, sendPasswordResetEmail } from '../services/passwordResetEmail.js'

const router = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
})
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many reset requests. Please try again later.' },
})

function createSession(user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' })
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, theme: user.theme },
  }
}

function hashResetToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function validEmail(email) {
  return typeof email === 'string'
    && email.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

router.post('/signup', authLimiter, async (request, response, next) => {
  try {
    const { name, email, password } = request.body
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return response.status(400).json({ message: 'Enter a name between 2 and 80 characters.' })
    }
    if (!validEmail(email)) {
      return response.status(400).json({ message: 'Enter a valid email address.' })
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return response.status(400).json({ message: 'Password must be between 8 and 128 characters.' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (await User.exists({ email: normalizedEmail })) {
      return response.status(409).json({ message: 'An account with this email already exists.' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash })
    return response.status(201).json(createSession(user))
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: 'An account with this email already exists.' })
    }
    return next(error)
  }
})

router.post('/login', authLimiter, async (request, response, next) => {
  try {
    const { email, password } = request.body
    if (!validEmail(email) || typeof password !== 'string') {
      return response.status(400).json({ message: 'Enter your email address and password.' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
    const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false
    if (!user || !passwordMatches) {
      return response.status(401).json({ message: 'Email or password is incorrect.' })
    }

    return response.json(createSession(user))
  } catch (error) {
    return next(error)
  }
})

router.get('/me', requireAuth, async (request, response, next) => {
  try {
    const user = await User.findById(request.userId).select('name email phone address theme mobile balance primaryAccountNo')
    if (!user) return response.status(401).json({ message: 'Your account is no longer available.' })
    return response.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      theme: user.theme,
      mobile: user.mobile,
      balance: user.balance,
      accountNumber: user.primaryAccountNo,
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/forgot-password', resetLimiter, async (request, response, next) => {
  try {
    if (!isEmailConfigured()) {
      return response.status(503).json({ message: 'Password reset email is not configured. Please contact support.' })
    }
    const { email } = request.body
    if (!validEmail(email)) {
      return response.status(400).json({ message: 'Enter a valid email address.' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (user) {
      const resetToken = randomBytes(32).toString('hex')
      user.passwordResetTokenHash = hashResetToken(resetToken)
      user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000)
      await user.save()
      try {
        await sendPasswordResetEmail(user.email, resetToken)
      } catch (error) {
        user.passwordResetTokenHash = undefined
        user.passwordResetExpiresAt = undefined
        await user.save()
        return next(error)
      }
    }

    return response.json({ message: 'If an account exists for that email, password reset instructions are on their way.' })
  } catch (error) {
    return next(error)
  }
})

router.post('/reset-password', resetLimiter, async (request, response, next) => {
  try {
    const { token, password } = request.body
    if (typeof token !== 'string' || token.length !== 64) {
      return response.status(400).json({ message: 'This password reset link is invalid or has expired.' })
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return response.status(400).json({ message: 'Password must be between 8 and 128 characters.' })
    }

    const user = await User.findOne({
      passwordResetTokenHash: hashResetToken(token),
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpiresAt')
    if (!user) {
      return response.status(400).json({ message: 'This password reset link is invalid or has expired.' })
    }

    user.passwordHash = await bcrypt.hash(password, 12)
    user.passwordResetTokenHash = undefined
    user.passwordResetExpiresAt = undefined
    await user.save()
    return response.json({ message: 'Your password has been updated. Sign in with your new password.' })
  } catch (error) {
    return next(error)
  }
})

export default router
