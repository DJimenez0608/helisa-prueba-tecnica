import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';

/** Mismo error para correo inexistente y contraseña incorrecta: no revela qué correos existen. */
export class InvalidCredentialsError extends DomainError {
  readonly type = DomainErrorType.UNAUTHENTICATED;
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('El correo o la contraseña no son correctos.');
  }
}
