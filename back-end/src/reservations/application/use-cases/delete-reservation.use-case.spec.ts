import type { TransactionRunner } from '../../../shared/domain/ports/transaction-runner.js';
import { Email } from '../../../users/domain/value-objects/email.js';
import { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';
import { ReservationNotFoundError } from '../../domain/errors/reservation-not-found.error.js';
import type { ReservationRepository } from '../../domain/ports/reservation.repository.js';
import { DeleteReservationUseCase } from './delete-reservation.use-case.js';

function buildUseCase(storedReservation: Reservation | null) {
  const transactionRunner = {
    runInTransaction: vi.fn((work: () => Promise<unknown>) => work()),
  };
  const reservationRepository = {
    findByIdLockingIt: vi.fn().mockResolvedValue(storedReservation),
    deleteById: vi.fn().mockResolvedValue(undefined),
  };
  const deleteReservationUseCase = new DeleteReservationUseCase(
    transactionRunner as unknown as TransactionRunner,
    reservationRepository as unknown as ReservationRepository,
  );
  return { deleteReservationUseCase, transactionRunner, reservationRepository };
}

describe('DeleteReservationUseCase', () => {
  it('deletes an existing reservation inside a transaction', async () => {
    const storedReservation = new Reservation({
      id: 'reservation-1',
      eventId: 'event-1',
      attendeeName: 'Ana Pérez',
      attendeeEmail: Email.create('ana@correo.com'),
      status: ReservationStatus.ACTIVE,
      createdByUserId: 'user-1',
      createdAt: new Date(),
      cancelledAt: null,
    });
    const {
      deleteReservationUseCase,
      transactionRunner,
      reservationRepository,
    } = buildUseCase(storedReservation);

    await deleteReservationUseCase.execute({ reservationId: 'reservation-1' });

    expect(transactionRunner.runInTransaction).toHaveBeenCalledOnce();
    expect(reservationRepository.deleteById).toHaveBeenCalledWith(
      'reservation-1',
    );
  });

  it('rejects a reservation that does not exist, without deleting anything', async () => {
    const { deleteReservationUseCase, reservationRepository } =
      buildUseCase(null);

    await expect(
      deleteReservationUseCase.execute({ reservationId: 'missing' }),
    ).rejects.toThrow(ReservationNotFoundError);
    expect(reservationRepository.deleteById).not.toHaveBeenCalled();
  });
});
