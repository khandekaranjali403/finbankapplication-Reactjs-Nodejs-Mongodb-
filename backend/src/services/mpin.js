import bcrypt from 'bcryptjs'

export const MAX_ATTEMPTS = 5
export const LOCK_MINUTES = 15

// The user must be loaded with +pinHash +pinFailedAttempts +pinLockedUntil.
// Returns null when the MPIN is correct, otherwise { status, code?, message }.
export async function checkMpin(user, mpin) {
  if (!user.pinHash) return { status: 400, message: 'Set up an MPIN first by registering with your mobile number.' }
  if (typeof mpin !== 'string' || !/^\d{6}$/.test(mpin)) return { status: 400, message: 'Enter your 6-digit MPIN.' }

  if (user.pinLockedUntil && user.pinLockedUntil > new Date()) {
    const minutes = Math.ceil((user.pinLockedUntil - Date.now()) / 60000)
    return { status: 423, code: 'LOCKED', message: `Too many wrong attempts. Try again in ${minutes} minute(s) or reset your MPIN.` }
  }

  if (!(await bcrypt.compare(mpin, user.pinHash))) {
    user.pinFailedAttempts = (user.pinFailedAttempts || 0) + 1
    if (user.pinFailedAttempts >= MAX_ATTEMPTS) {
      user.pinLockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000)
      user.pinFailedAttempts = 0
      await user.save()
      return { status: 423, code: 'LOCKED', message: `Too many wrong attempts. Your MPIN is locked for ${LOCK_MINUTES} minutes.` }
    }
    await user.save()
    return { status: 401, message: `MPIN is incorrect. ${MAX_ATTEMPTS - user.pinFailedAttempts} attempt(s) left.` }
  }

  if (user.pinFailedAttempts || user.pinLockedUntil) {
    user.pinFailedAttempts = 0
    user.pinLockedUntil = undefined
    await user.save()
  }
  return null
}
