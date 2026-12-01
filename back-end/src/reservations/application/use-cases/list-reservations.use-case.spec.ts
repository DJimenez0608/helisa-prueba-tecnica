import { Email } from '../../../users/domain/value-objects/email.js';
import { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';
import type { ReservationRepository } from '../../domain/ports/reservation.repository.js';
import { ListReservationsUseCase } from './list-reservations.use-case.js';

function buildReservation(id: string, status: ReservationStatus) {
  return new Reservation({
    id,
    eventId: 'event-1',
    attendeeName: `Asistente ${id}`,
    attendeeEmail: Email.create(`${id}@correo.com`),
    status,
    createdByUserId: 'user-1',
    createdAt: new Date('2026-12-01T15:00:00.000Z'),
    cancelledAt:
      status === ReservationStatus.CANCELLED
        ? new Date('2026-12-01T16:00:00.000Z')
        : null,
  });
}

function buildUseCase(storedReservations: Reservation[]) {
  const reservationRepository = {
    findAllNewestFirst: vi.fn().mockResolvedValue(storedReservations),
  };
  const listReservations = new ListReservationsUseCase(
    reservationRepository as unknown as ReservationRepository,
  );
  return { listReservations, reservationRepository };
}

describe('ListReservationsUseCase', () => {
  it('returns the active and cancelled reservations in the repository order', async () => {
    const newest = buildReservation('newest', ReservationStatus.CANCELLED);
    const oldest = buildReservation('oldest', ReservationStatus.ACTIVE);
    const { listReservations, reservationRepository } = buildUseCase([
      newest,
      oldest,
    ]);

    const reservations = await listReservations.execute({});

    expect(reservations).toEqual([newest, oldest]);
    expect(reservationRepository.findAllNewestFirst).toHaveBeenCalledWith({
      eventId: undefined,
    });
  });

  it('filters by the requested event', async () => {
    const { listReservations, reservationRepository } = buildUseCase([]);

    await listReservations.execute({ eventId: 'event-1' });

    expect(reservationRepository.findAllNewestFirst).toHaveBeenCalledWith({
      eventId: 'event-1',
    });
  });

  it('returns an empty list when there are no reservations', async () => {
    const { listReservations } = buildUseCase([]);

    await expect(listReservations.execute({})).resolves.toEqual([]);
  });
});
