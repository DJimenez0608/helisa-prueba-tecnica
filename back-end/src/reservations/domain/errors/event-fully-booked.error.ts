import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';

export class EventFullyBookedError extends DomainError {
  readonly type = DomainErrorType.CONFLICT;
  readonly code = 'EVENT_FULLY_BOOKED';

  constructor(eventId: string, capacity: number) {
    super('El evento ya no tiene lugares disponibles.', { eventId, capacity });
  }
}
