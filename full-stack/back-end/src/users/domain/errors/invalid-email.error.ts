import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';

export class InvalidEmailError extends DomainError {
  readonly type = DomainErrorType.INVALID_INPUT;
  readonly code = 'INVALID_EMAIL';

  constructor(email: string) {
    super('El correo electrónico no tiene un formato válido.', { email });
  }
}
