import { DomainErrorType } from './domain-error-type.js';

/**
 * Clase base de todos los errores de negocio de la aplicación.
 *
 * Cada error concreto hereda de esta clase y define:
 * - `type`: la categoría del error, que la infraestructura traduce a un código HTTP.
 * - `code`: un identificador estable que el front-end puede usar para reaccionar al error.
 *
 * @example
 * export class UserNotFoundError extends DomainError {
 *   readonly type = DomainErrorType.NOT_FOUND;
 *   readonly code = 'USER_NOT_FOUND';
 *
 *   constructor(userId: string) {
 *     super(`No existe un usuario con id ${userId}.`, { userId });
 *   }
 * }
 */
export abstract class DomainError extends Error {
  abstract readonly type: DomainErrorType;
  abstract readonly code: string;

  protected constructor(
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
