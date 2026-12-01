import { Injectable } from '@nestjs/common';
import { Clock } from '../../../shared/domain/ports/clock.js';
import { TransactionRunner } from '../../../shared/domain/ports/transaction-runner.js';
import type { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationNotFoundError } from '../../domain/errors/reservation-not-found.error.js';
import { ReservationRepository } from '../../domain/ports/reservation.repository.js';

export interface CancelReservationCommand {
  reservationId: string;
}

@Injectable()
export class CancelReservationUseCase {
  constructor(
    private readonly transactionRunner: TransactionRunner,
    private readonly reservationRepository: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  execute(command: CancelReservationCommand): Promise<Reservation> {
    return this.transactionRunner.runInTransaction(async () => {
      const reservation = await this.reservationRepository.findByIdLockingIt(
        command.reservationId,
      );
      if (!reservation) {
        throw new ReservationNotFoundError(command.reservationId);
      }
      // Cancelar una reserva ya cancelada no cambia nada: ni su fecha ni la disponibilidad.
      if (!reservation.isActive()) {
        return reservation;
      }

      const cancelledReservation = reservation.cancel(this.clock.now());
      await this.reservationRepository.saveCancellation(cancelledReservation);
      return cancelledReservation;
    });
  }
}
