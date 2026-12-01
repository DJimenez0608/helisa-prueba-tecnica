import { readAccessToken } from '../auth/token-storage.js'
import { buildErrorFromResponse, buildNetworkError } from './api-error.js'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

let notifyRejectedSession = () => {}

/** Se llama cuando el back-end rechaza el token guardado (expiró o es inválido). */
export function onRejectedSession(listener) {
  notifyRejectedSession = listener
}

/**
 * Cliente HTTP de la aplicación. Envía y recibe JSON y, si hay una sesión
 * iniciada, adjunta el token en el encabezado `Authorization`.
 *
 * Si la respuesta no es exitosa, lanza un `ApiError` con el `status`, el `code`
 * y el `message` que envía el back-end. Si no hay conexión, `status` es `0`.
 *
 * @returns {Promise<{ status: number, body: unknown }>}
 */
async function send(method, path, body) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const accessToken = readAccessToken()
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw buildNetworkError()
  }

  if (!response.ok) {
    const error = await buildErrorFromResponse(response)
    if (response.status === 401 && accessToken) {
      notifyRejectedSession()
    }
    throw error
  }

  const hasBody = response.status !== 204 && response.headers.get('content-length') !== '0'
  return { status: response.status, body: hasBody ? await response.json() : undefined }
}

const sendForBody = async (method, path, body) => (await send(method, path, body)).body

/**
 * @example
 * const events = await httpClient.get('/events')
 * const { status, body } = await httpClient.send('POST', '/reservations', payload)
 */
export const httpClient = {
  send,
  get: (path) => sendForBody('GET', path),
  post: (path, body) => sendForBody('POST', path, body),
  patch: (path, body) => sendForBody('PATCH', path, body),
  put: (path, body) => sendForBody('PUT', path, body),
  delete: (path) => sendForBody('DELETE', path),
}
