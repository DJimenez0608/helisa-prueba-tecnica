import { Email } from '../../../users/domain/value-objects/email.js';
import { ReservationStatus } from '../enums/reservation-status.enum.js';
import { Reservation } from './reservation.entity.js';

const CREATED_AT = new Date('2026-12-01T15:00:00.000Z');
const CANCELLED_AT = new Date('2026-12-01T16:30:00.000Z');

function buildActiveReservation() {
  return new Reservation({
    id: 'reservation-1',
    eventId: 'event-1',
    attendeeName: 'Ana Pérez',
    attendeeEmail: Email.create('ana@correo.com'),
    status: ReservationStatus.ACTIVE,
    createdByUserId: 'user-1',
    createdAt: CREATED_AT,
    cancelledAt: null,
  });
}

describe('Reservation.cancel', () => {
  it('returns a cancelled copy with the cancellation date, keeping the rest of its data', () => {
    const activeReservation = buildActiveReservation();

    const cancelledReservation = activeReservation.cancel(CANCELLED_AT);

    expect(cancelledReservation).toMatchObject({
      id: 'reservation-1',
      eventId: 'event-1',
      attendeeName: 'Ana Pérez',
      attendeeEmail: Email.create('ana@correo.com'),
      status: ReservationStatus.CANCELLED,
      createdByUserId: 'user-1',
      createdAt: CREATED_AT,
      cancelledAt: CANCELLED_AT,
    });
    expect(cancelledReservation.isActive()).toBe(false);
    expect(activeReservation.isActive()).toBe(true);
  });

  it('keeps the original cancellation date when it is cancelled again', () => {
    const cancelledReservation = buildActiveReservation().cancel(CANCELLED_AT);

    const cancelledAgain = cancelledReservation.cancel(
      new Date('2026-12-02T10:00:00.000Z'),
    );

    expect(cancelledAgain).toBe(cancelledReservation);
    expect(cancelledAgain.cancelledAt).toEqual(CANCELLED_AT);
  });
});
