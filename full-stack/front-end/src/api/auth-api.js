import { httpClient } from './http-client.js'

/** @returns {Promise<{ accessToken: string, expiresIn: number }>} */
export function signIn(email, password) {
  return httpClient.post('/auth/login', { email, password })
}

/** @returns {Promise<{ id: string, email: string, fullName: string, role: 'ADMIN' | 'MANAGER' | 'VIEWER', createdAt: string }>} */
export function fetchAuthenticatedUser() {
  return httpClient.get('/auth/me')
}
