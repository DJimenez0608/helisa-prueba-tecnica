/**
 * Error de una petición a la API. Si el back-end respondió con su forma de error
 * (`{ statusCode, code, message, details }`), la conserva; si no hubo respuesta
 * (sin conexión, back-end caído), `status` es `0`.
 */
export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const NETWORK_ERROR_MESSAGE =
  'No fue posible conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
const SERVER_ERROR_MESSAGE = 'Ocurrió un error inesperado en el servidor. Inténtalo de nuevo.'
const VALIDATION_ERROR_MESSAGE = 'Revisa los datos enviados: hay campos vacíos o con un formato inválido.'

export function buildNetworkError() {
  return new ApiError({ status: 0, code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE })
}

/** Construye el error a partir de la respuesta, aunque el cuerpo no sea JSON (p. ej. un 502 del proxy). */
export async function buildErrorFromResponse(response) {
  const body = await response.json().catch(() => null)
  return new ApiError({
    status: response.status,
    code: body?.code ?? 'UNKNOWN_ERROR',
    message: body?.message ?? SERVER_ERROR_MESSAGE,
    details: body?.details,
  })
}

/** Mensaje para mostrarle al usuario a partir de cualquier error. */
export function describeError(error) {
  if (!(error instanceof ApiError)) {
    return SERVER_ERROR_MESSAGE
  }
  if (error.status === 0) {
    return NETWORK_ERROR_MESSAGE
  }
  if (error.status >= 500) {
    return SERVER_ERROR_MESSAGE
  }
  if (error.code === 'VALIDATION_FAILED') {
    return VALIDATION_ERROR_MESSAGE
  }
  return error.message
}
