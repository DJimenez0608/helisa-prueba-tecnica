import type { Clock } from '../../../shared/domain/ports/clock.js';
import type { TransactionRunner } from '../../../shared/domain/ports/transaction-runner.js';
import { Email } from '../../../users/domain/value-objects/email.js';
import { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';
import { ReservationNotFoundError } from '../../domain/errors/reservation-not-found.error.js';
import type { ReservationRepository } from '../../domain/ports/reservation.repository.js';
import { CancelReservationUseCase } from './cancel-reservation.use-case.js';

const NOW = new Date('2026-12-01T16:30:00.000Z');
const EARLIER_CANCELLATION = new Date('2026-12-01T10:00:00.000Z');

function buildReservation(status: ReservationStatus) {
  return new Reservation({
    id: 'reservation-1',
    eventId: 'event-1',
    attendeeName: 'Ana Pérez',
    attendeeEmail: Email.create('ana@correo.com'),
    status,
    createdByUserId: 'user-1',
    createdAt: new Date('2026-12-01T09:00:00.000Z'),
    cancelledAt:
      status === ReservationStatus.CANCELLED ? EARLIER_CANCELLATION : null,
  });
}

function buildUseCase(storedReservation: Reservation | null) {
  const transactionRunner = {
    runInTransaction: vi.fn((work: () => Promise<unknown>) => work()),
  };
  const reservationRepository = {
    findByIdLockingIt: vi.fn().mockResolvedValue(storedReservation),
    saveCancellation: vi.fn().mockResolvedValue(undefined),
  };
  const clock = { now: () => NOW };
  const cancelReservationUseCase = new CancelReservationUseCase(
    transactionRunner as unknown as TransactionRunner,
    reservationRepository as unknown as ReservationRepository,
    clock as Clock,
  );
  return { cancelReservationUseCase, transactionRunner, reservationRepository };
}

describe('CancelReservationUseCase', () => {
  it('cancels an active reservation now, inside a transaction', async () => {
    const {
      cancelReservationUseCase,
      transactionRunner,
      reservationRepository,
    } = buildUseCase(buildReservation(ReservationStatus.ACTIVE));

    const reservation = await cancelReservationUseCase.execute({
      reservationId: 'reservation-1',
    });

    expect(transactionRunner.runInTransaction).toHaveBeenCalledOnce();
    expect(reservation.status).toBe(ReservationStatus.CANCELLED);
    expect(reservation.cancelledAt).toEqual(NOW);
    expect(reservationRepository.saveCancellation).toHaveBeenCalledWith(
      reservation,
    );
  });

  it('returns an already cancelled reservation untouched', async () => {
    const alreadyCancelled = buildReservation(ReservationStatus.CANCELLED);
    const { cancelReservationUseCase, reservationRepository } =
      buildUseCase(alreadyCancelled);

    const reservation = await cancelReservationUseCase.execute({
      reservationId: 'reservation-1',
    });

    expect(reservation).toBe(alreadyCancelled);
    expect(reservation.cancelledAt).toEqual(EARLIER_CANCELLATION);
    expect(reservationRepository.saveCancellation).not.toHaveBeenCalled();
  });

  it('rejects a reservation that does not exist', async () => {
    const { cancelReservationUseCase, reservationRepository } =
      buildUseCase(null);

    await expect(
      cancelReservationUseCase.execute({ reservationId: 'missing' }),
    ).rejects.toThrow(ReservationNotFoundError);
    expect(reservationRepository.saveCancellation).not.toHaveBeenCalled();
  });
});
