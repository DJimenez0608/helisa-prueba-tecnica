import { Email } from '../../../users/domain/value-objects/email.js';
import { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';
import type { ReservationDataEntity } from './reservation.data-entity.js';

function toReservationStatus(rawStatus: string): ReservationStatus {
  const knownStatuses: string[] = Object.values(ReservationStatus);
  if (!knownStatuses.includes(rawStatus)) {
    throw new Error(
      `Estado de reserva desconocido en la base de datos: ${rawStatus}`,
    );
  }
  return rawStatus as ReservationStatus;
}

export function toReservationDomainEntity(
  row: ReservationDataEntity,
): Reservation {
  return new Reservation({
    id: row.id,
    eventId: row.eventId,
    attendeeName: row.attendeeName,
    attendeeEmail: Email.create(row.attendeeEmail),
    status: toReservationStatus(row.status),
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt,
    cancelledAt: row.cancelledAt,
  });
}
