import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import requireAuth from '../middleware/requireAuth.js'
import { checkMpin } from '../services/mpin.js'

const router = Router()

const MAX_TRUSTED_DEVICES = 5

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
})

const hmac = (value) => createHmac('sha256', process.env.JWT_SECRET).update(value).digest('hex')
const hashDevice = (deviceId) => hmac(`device:${deviceId}`)
const validMobile = (mobile) => typeof mobile === 'string' && /^[6-9]\d{9}$/.test(mobile)
const validDeviceId = (deviceId) => typeof deviceId === 'string' && deviceId.length >= 16 && deviceId.length <= 100

function validateMpin(mpin) {
  if (typeof mpin !== 'string' || !/^\d{6}$/.test(mpin)) return 'MPIN must be exactly 6 digits.'
  if (/^(\d)\1{5}$/.test(mpin) || '0123456789'.includes(mpin) || '9876543210'.includes(mpin)) {
    return 'Choose an MPIN that is not repeated or sequential digits.'
  }
  return null
}

function maskAccount(number) {
  return number ? `XXXXXXXX${number.slice(-4)}` : ''
}

function createSession(user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' })
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, theme: user.theme },
  }
}

function signVerification(mobile) {
  return jwt.sign({ purpose: 'mobile-verified', mobile }, process.env.JWT_SECRET, { expiresIn: '10m' })
}

function readVerification(token, mobile) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    return payload.purpose === 'mobile-verified' && payload.mobile === mobile
  } catch {
    return false
  }
}

function newAccountNumber() {
  return `0${randomInt(10 ** 10, 10 ** 11 - 1)}`.slice(0, 12)
}

async function trustDevice(user, deviceId) {
  const hash = hashDevice(deviceId)
  const devices = user.trustedDevices || []
  if (devices.includes(hash)) return
  user.trustedDevices = [...devices, hash].slice(-MAX_TRUSTED_DEVICES)
}

// Step 1: send OTP. SMS is simulated, so the OTP is returned for demo use.
router.post('/otp', limiter, (request, response) => {
  const { mobile } = request.body
  if (!validMobile(mobile)) {
    return response.status(400).json({ message: 'Enter a valid 10-digit mobile number.' })
  }
  const otp = String(randomInt(100000, 1000000))
  const salt = randomBytes(8).toString('hex')
  const otpToken = jwt.sign({ purpose: 'otp', mobile, salt, proof: hmac(`${mobile}:${otp}:${salt}`) }, process.env.JWT_SECRET, { expiresIn: '5m' })
  const body = { otpToken, message: 'OTP sent to your mobile number.' }
  if (process.env.OTP_DEMO_MODE !== 'false') body.demoOtp = otp
  return response.json(body)
})

// Step 2: verify OTP (mobile/SIM + identity) and fetch linked accounts.
router.post('/verify-otp', limiter, async (request, response, next) => {
  try {
    const { mobile, otp, otpToken } = request.body
    if (!validMobile(mobile) || typeof otp !== 'string' || typeof otpToken !== 'string') {
      return response.status(400).json({ message: 'Enter the OTP sent to your mobile number.' })
    }
    let payload
    try {
      payload = jwt.verify(otpToken, process.env.JWT_SECRET)
    } catch {
      return response.status(400).json({ message: 'This OTP has expired. Request a new one.' })
    }
    const expected = Buffer.from(hmac(`${mobile}:${otp}:${payload.salt}`))
    const actual = Buffer.from(payload.proof || '')
    if (payload.purpose !== 'otp' || payload.mobile !== mobile
      || expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return response.status(400).json({ message: 'The OTP is incorrect.' })
    }

    const user = await User.findOne({ mobile })
    return response.json({
      verifyToken: signVerification(mobile),
      registered: Boolean(user),
      accounts: user
        ? [{ type: 'Savings account', number: maskAccount(user.primaryAccountNo), holder: user.name }]
        : [],
    })
  } catch (error) {
    return next(error)
  }
})

// Step 3 (new customer): create profile, savings account and MPIN.
router.post('/register', limiter, async (request, response, next) => {
  try {
    const { mobile, verifyToken, name, mpin, deviceId } = request.body
    if (!validMobile(mobile) || !readVerification(verifyToken, mobile)) {
      return response.status(401).json({ message: 'Verify your mobile number to continue.' })
    }
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return response.status(400).json({ message: 'Enter a name between 2 and 80 characters.' })
    }
    const mpinError = validateMpin(mpin)
    if (mpinError) return response.status(400).json({ message: mpinError })
    if (!validDeviceId(deviceId)) return response.status(400).json({ message: 'Device could not be identified.' })
    if (await User.exists({ mobile })) {
      return response.status(409).json({ message: 'This mobile number is already registered. Sign in or reset your MPIN.' })
    }

    const user = new User({
      name: name.trim(),
      email: `${mobile}@mobile.finabank.local`,
      phone: mobile,
      mobile,
      primaryAccountNo: newAccountNumber(),
      passwordHash: await bcrypt.hash(randomBytes(24).toString('hex'), 12),
      pinHash: await bcrypt.hash(mpin, 12),
    })
    await trustDevice(user, deviceId)
    await user.save()
    return response.status(201).json(createSession(user))
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: 'This mobile number is already registered.' })
    }
    return next(error)
  }
})

// Existing customer: MPIN login with device and account-status validation.
router.post('/login', limiter, async (request, response, next) => {
  try {
    const { mobile, mpin, deviceId, verifyToken } = request.body
    if (!validMobile(mobile) || typeof mpin !== 'string' || !/^\d{6}$/.test(mpin) || !validDeviceId(deviceId)) {
      return response.status(400).json({ message: 'Enter your 6-digit MPIN.' })
    }

    const user = await User.findOne({ mobile }).select('+pinHash +pinFailedAttempts +pinLockedUntil +trustedDevices')
    if (!user || !user.pinHash) {
      return response.status(401).json({ message: 'MPIN is incorrect.' })
    }
    if (user.status !== 'active') {
      return response.status(403).json({ code: 'ACCOUNT_BLOCKED', message: 'Your account is blocked. Please contact support.' })
    }
    const failure = await checkMpin(user, mpin)
    if (failure) return response.status(failure.status).json({ code: failure.code, message: failure.message })

    const known = user.trustedDevices.includes(hashDevice(deviceId))
    if (!known) {
      if (!readVerification(verifyToken, mobile)) {
        return response.status(403).json({ code: 'DEVICE_VERIFICATION_REQUIRED', message: 'New device detected. Verify your mobile number with an OTP.' })
      }
      await trustDevice(user, deviceId)
    }

    user.pinFailedAttempts = 0
    user.pinLockedUntil = undefined
    await user.save()
    return response.json(createSession(user))
  } catch (error) {
    return next(error)
  }
})

// Biometric login: the device unlocks a secret it stores after biometric verification.
router.post('/biometric/enable', requireAuth, async (request, response, next) => {
  try {
    const user = await User.findById(request.userId)
    if (!user?.mobile) return response.status(400).json({ message: 'Biometric login needs a mobile-registered account.' })
    const secret = randomBytes(32).toString('hex')
    user.biometricSecretHash = hmac(`bio:${secret}`)
    await user.save()
    return response.json({ secret })
  } catch (error) {
    return next(error)
  }
})

router.post('/biometric/login', limiter, async (request, response, next) => {
  try {
    const { mobile, secret, deviceId } = request.body
    if (!validMobile(mobile) || typeof secret !== 'string' || !validDeviceId(deviceId)) {
      return response.status(400).json({ message: 'Biometric sign-in failed. Use your MPIN.' })
    }
    const user = await User.findOne({ mobile }).select('+biometricSecretHash +trustedDevices +pinLockedUntil')
    const matches = user?.biometricSecretHash === hmac(`bio:${secret}`)
    if (!user || !matches || !user.trustedDevices.includes(hashDevice(deviceId))) {
      return response.status(401).json({ message: 'Biometric sign-in failed. Use your MPIN.' })
    }
    if (user.status !== 'active') {
      return response.status(403).json({ code: 'ACCOUNT_BLOCKED', message: 'Your account is blocked. Please contact support.' })
    }
    if (user.pinLockedUntil && user.pinLockedUntil > new Date()) {
      return response.status(423).json({ code: 'LOCKED', message: 'Your account is temporarily locked.' })
    }
    return response.json(createSession(user))
  } catch (error) {
    return next(error)
  }
})

// Forgot MPIN: OTP-verified reset, which also clears any lock and trusts this device.
router.post('/reset-mpin', limiter, async (request, response, next) => {
  try {
    const { mobile, verifyToken, mpin, deviceId } = request.body
    if (!validMobile(mobile) || !readVerification(verifyToken, mobile)) {
      return response.status(401).json({ message: 'Verify your mobile number to continue.' })
    }
    const mpinError = validateMpin(mpin)
    if (mpinError) return response.status(400).json({ message: mpinError })
    if (!validDeviceId(deviceId)) return response.status(400).json({ message: 'Device could not be identified.' })

    const user = await User.findOne({ mobile }).select('+trustedDevices')
    if (!user) return response.status(404).json({ message: 'No account is registered with this mobile number.' })
    user.pinHash = await bcrypt.hash(mpin, 12)
    user.pinFailedAttempts = 0
    user.pinLockedUntil = undefined
    user.biometricSecretHash = undefined
    await trustDevice(user, deviceId)
    await user.save()
    return response.json({ message: 'Your MPIN has been reset. Sign in with your new MPIN.' })
  } catch (error) {
    return next(error)
  }
})

export default router
