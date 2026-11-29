import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';
import type { Email } from '../value-objects/email.js';

export class EmailAlreadyRegisteredError extends DomainError {
  readonly type = DomainErrorType.CONFLICT;
  readonly code = 'EMAIL_ALREADY_REGISTERED';

  constructor(email: Email) {
    super('Ya existe un usuario registrado con ese correo.', {
      email: email.value,
    });
  }
}
