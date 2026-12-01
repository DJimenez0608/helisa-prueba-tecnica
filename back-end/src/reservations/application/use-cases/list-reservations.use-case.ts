import { Injectable } from '@nestjs/common';
import type { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationRepository } from '../../domain/ports/reservation.repository.js';

export interface ListReservationsQuery {
  eventId?: string;
}

@Injectable()
export class ListReservationsUseCase {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  execute(query: ListReservationsQuery): Promise<Reservation[]> {
    return this.reservationRepository.findAllNewestFirst({
      eventId: query.eventId,
    });
  }
}
