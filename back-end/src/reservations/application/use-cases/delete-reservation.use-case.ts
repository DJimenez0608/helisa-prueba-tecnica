import { Injectable } from '@nestjs/common';
import { TransactionRunner } from '../../../shared/domain/ports/transaction-runner.js';
import { ReservationNotFoundError } from '../../domain/errors/reservation-not-found.error.js';
import { ReservationRepository } from '../../domain/ports/reservation.repository.js';

export interface DeleteReservationCommand {
  reservationId: string;
}

@Injectable()
export class DeleteReservationUseCase {
  constructor(
    private readonly transactionRunner: TransactionRunner,
    private readonly reservationRepository: ReservationRepository,
  ) {}

  execute(command: DeleteReservationCommand): Promise<void> {
    return this.transactionRunner.runInTransaction(async () => {
      const reservation = await this.reservationRepository.findByIdLockingIt(
        command.reservationId,
      );
      if (!reservation) {
        throw new ReservationNotFoundError(command.reservationId);
      }
      await this.reservationRepository.deleteById(reservation.id);
    });
  }
}
