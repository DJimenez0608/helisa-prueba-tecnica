import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';

export class EventAlreadyStartedError extends DomainError {
  readonly type = DomainErrorType.BUSINESS_RULE_VIOLATION;
  readonly code = 'EVENT_ALREADY_STARTED';

  constructor(eventId: string, startsAt: Date) {
    super(
      'No se puede reservar en este evento porque ya empezó o ya ocurrió.',
      { eventId, startsAt: startsAt.toISOString() },
    );
  }
}
