import { getCurrentUser, request, storeToken } from './auth.js'

const DEVICE_KEY = 'finabank_device_id'
const MOBILE_KEY = 'finabank_mobile'
const BIOMETRIC_KEY = 'finabank_biometric'

export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export const getRememberedMobile = () => localStorage.getItem(MOBILE_KEY) || ''
export const rememberMobile = (mobile) => localStorage.setItem(MOBILE_KEY, mobile)

export function forgetMobile() {
  localStorage.removeItem(MOBILE_KEY)
  localStorage.removeItem(BIOMETRIC_KEY)
}

async function completeSession(session) {
  storeToken(session.token)
  return getCurrentUser(session.token)
}

export const sendOtp = (mobile) => request('/mobile/otp', { method: 'POST', body: { mobile } })

export const verifyOtp = (mobile, otp, otpToken) =>
  request('/mobile/verify-otp', { method: 'POST', body: { mobile, otp, otpToken } })

export async function registerCustomer({ mobile, verifyToken, name, mpin }) {
  const session = await request('/mobile/register', {
    method: 'POST',
    body: { mobile, verifyToken, name, mpin, deviceId: getDeviceId() },
  })
  return completeSession(session)
}

export async function loginWithMpin({ mobile, mpin, verifyToken }) {
  const session = await request('/mobile/login', {
    method: 'POST',
    body: { mobile, mpin, verifyToken, deviceId: getDeviceId() },
  })
  return completeSession(session)
}

export function resetMpin({ mobile, verifyToken, mpin }) {
  localStorage.removeItem(BIOMETRIC_KEY)
  return request('/mobile/reset-mpin', {
    method: 'POST',
    body: { mobile, verifyToken, mpin, deviceId: getDeviceId() },
  })
}

const toBase64 = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)))
const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0))

export async function biometricSupported() {
  try {
    return Boolean(window.PublicKeyCredential
      && await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

export function biometricEnabledFor(mobile) {
  try {
    return JSON.parse(localStorage.getItem(BIOMETRIC_KEY) || '{}').mobile === mobile
  } catch {
    return false
  }
}

// The device biometric prompt gates a server-issued secret stored on this device.
export async function enableBiometric(token, user) {
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Finabank' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: user.mobile, displayName: user.name },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      timeout: 60000,
    },
  })
  const { secret } = await request('/mobile/biometric/enable', { method: 'POST', token })
  localStorage.setItem(BIOMETRIC_KEY, JSON.stringify({
    mobile: user.mobile,
    credentialId: toBase64(credential.rawId),
    secret,
  }))
}

export async function loginWithBiometric(mobile) {
  const stored = JSON.parse(localStorage.getItem(BIOMETRIC_KEY) || '{}')
  if (stored.mobile !== mobile) throw new Error('Biometric login is not set up on this device.')
  await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id: fromBase64(stored.credentialId) }],
      userVerification: 'required',
      timeout: 60000,
    },
  })
  const session = await request('/mobile/biometric/login', {
    method: 'POST',
    body: { mobile, secret: stored.secret, deviceId: getDeviceId() },
  })
  return completeSession(session)
}
