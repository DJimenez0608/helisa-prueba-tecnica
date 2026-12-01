import { Injectable } from '@nestjs/common';
import { Clock } from '../../../shared/domain/ports/clock.js';
import { EventAvailability } from '../../domain/entities/event-availability.js';
import { EventRepository } from '../../domain/ports/event.repository.js';

@Injectable()
export class ListEventsWithAvailabilityUseCase {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<EventAvailability[]> {
    const eventsWithCounts =
      await this.eventRepository.findAllWithActiveReservationCount();
    const now = this.clock.now();
    return eventsWithCounts.map(
      ({ event, activeReservationCount }) =>
        new EventAvailability(event, activeReservationCount, now),
    );
  }
}
