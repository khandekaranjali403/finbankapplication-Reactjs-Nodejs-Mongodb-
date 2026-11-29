const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'finabank_access_token'

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(result.message || 'The request could not be completed.')
    error.code = result.code
    throw error
  }
  return result
}

export { request }

export function storeToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

function saveSession(session) {
  localStorage.setItem(TOKEN_KEY, session.token)
  return session.user
}

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
}

export async function signIn(email, password) {
  const session = await request('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
  return saveSession(session)
}

export async function signUp(name, email, password) {
  const session = await request('/auth/signup', {
    method: 'POST',
    body: { name, email, password },
  })
  return saveSession(session)
}

export function getCurrentUser(token) {
  return request('/auth/me', { token })
}

export function requestPasswordReset(email) {
  return request('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

export function resetPassword(token, password) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
  })
}
