import { getAccessToken, request } from './auth.js'

const call = (path, options = {}) => request(path, { ...options, token: getAccessToken() })

export const getUpiProfile = () => call('/upi/profile')
export const lookupUpi = (upiId) => call(`/upi/lookup?upiId=${encodeURIComponent(upiId)}`)
export const getUpiTransactions = () => call('/upi/transactions')
export const payUpi = (body) => call('/upi/pay', { method: 'POST', body })
