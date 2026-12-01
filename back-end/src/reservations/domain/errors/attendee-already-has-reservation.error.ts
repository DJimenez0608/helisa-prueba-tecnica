import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';
import type { Email } from '../../../users/domain/value-objects/email.js';

export class AttendeeAlreadyHasReservationError extends DomainError {
  readonly type = DomainErrorType.CONFLICT;
  readonly code = 'ATTENDEE_ALREADY_HAS_RESERVATION';

  constructor(eventId: string, attendeeEmail: Email, reservationId?: string) {
    super(
      'Este correo ya tiene una reserva vigente en el evento, registrada a otro nombre.',
      { eventId, attendeeEmail: attendeeEmail.value, reservationId },
    );
  }
}
