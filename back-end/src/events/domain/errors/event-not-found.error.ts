import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';

export class EventNotFoundError extends DomainError {
  readonly type = DomainErrorType.NOT_FOUND;
  readonly code = 'EVENT_NOT_FOUND';

  constructor(eventId: string) {
    super('El evento no existe.', { eventId });
  }
}
