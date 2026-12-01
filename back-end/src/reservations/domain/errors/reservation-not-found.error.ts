import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';

export class ReservationNotFoundError extends DomainError {
  readonly type = DomainErrorType.NOT_FOUND;
  readonly code = 'RESERVATION_NOT_FOUND';

  constructor(reservationId: string) {
    super('La reserva no existe o ya fue eliminada.', { reservationId });
  }
}
