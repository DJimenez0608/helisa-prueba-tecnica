/**
 * Categoría de negocio de un error. El dominio no conoce HTTP: la capa de
 * infraestructura traduce cada tipo al código HTTP correspondiente.
 */
export enum DomainErrorType {
  /** Datos de entrada que no cumplen el formato esperado. */
  INVALID_INPUT = 'INVALID_INPUT',
  /** No hay un usuario autenticado o sus credenciales no son válidas. */
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  /** El usuario está autenticado, pero no tiene permiso para la acción. */
  FORBIDDEN = 'FORBIDDEN',
  /** El recurso solicitado no existe. */
  NOT_FOUND = 'NOT_FOUND',
  /** La acción choca con el estado actual de un recurso (por ejemplo, un duplicado). */
  CONFLICT = 'CONFLICT',
  /** Los datos tienen el formato correcto, pero la acción incumple una regla de negocio. */
  BUSINESS_RULE_VIOLATION = 'BUSINESS_RULE_VIOLATION',
}
