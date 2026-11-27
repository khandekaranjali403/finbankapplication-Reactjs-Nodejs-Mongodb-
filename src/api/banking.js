import { getAccessToken } from './auth.js'

async function request(path, { method = 'GET', body } = {}) {
  const token = getAccessToken()
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  if (response.status === 204) return null

  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message || 'The request could not be completed.')
  return result
}

export const getBeneficiaries = () => request('/beneficiaries')
export const createBeneficiary = (beneficiary) => request('/beneficiaries', { method: 'POST', body: beneficiary })
export const updateBeneficiary = (id, beneficiary) => request(`/beneficiaries/${id}`, { method: 'PATCH', body: beneficiary })
export const deleteBeneficiary = (id) => request(`/beneficiaries/${id}`, { method: 'DELETE' })
export const getLoans = () => request('/loans')
export const createLoan = (loan) => request('/loans', { method: 'POST', body: loan })
export const getAccounts = () => request('/accounts')
export const createAccount = (account) => request('/accounts', { method: 'POST', body: account })
export const updateAccount = (id, account) => request(`/accounts/${id}`, { method: 'PATCH', body: account })
export const deleteAccount = (id) => request(`/accounts/${id}`, { method: 'DELETE' })
export const getCreditCards = () => request('/cards')
export const applyForCreditCard = (application) => request('/cards', { method: 'POST', body: application })
export const getProfile = () => request('/profile')
export const updateProfile = (profile) => request('/profile', { method: 'PATCH', body: profile })
export const getSettings = () => request('/settings')
export const updateSettings = (settings) => request('/settings', { method: 'PATCH', body: settings })
