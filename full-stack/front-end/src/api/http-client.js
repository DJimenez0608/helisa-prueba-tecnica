import { readAccessToken } from '../auth/token-storage.js'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

/**
 * Cliente HTTP de la aplicación. Envía y recibe JSON y, si hay una sesión
 * iniciada, adjunta el token en el encabezado `Authorization`.
 *
 * Si la respuesta no es exitosa, lanza un `Error` con el `status` HTTP.
 * Todavía no lee el cuerpo del error que envía el back-end.
 *
 * @example
 * const events = await httpClient.get('/events')
 * await httpClient.post('/reservations', { eventId, attendeeName, attendeeEmail })
 */
async function request(method, path, body) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const accessToken = readAccessToken()
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (!response.ok) {
    const error = new Error(`La petición ${method} ${path} falló con estado ${response.status}`)
    error.status = response.status
    throw error
  }

  const hasBody = response.status !== 204 && response.headers.get('content-length') !== '0'
  return hasBody ? response.json() : undefined
}

export const httpClient = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
}
