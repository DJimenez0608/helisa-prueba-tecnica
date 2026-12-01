import type { Clock } from '../../../shared/domain/ports/clock.js';
import { Event } from '../../domain/entities/event.entity.js';
import type { EventRepository } from '../../domain/ports/event.repository.js';
import { ListEventsWithAvailabilityUseCase } from './list-events-with-availability.use-case.js';

const NOW = new Date('2026-12-01T15:00:00.000Z');

function buildEvent(id: string, startsAt: Date, capacity: number) {
  return new Event({
    id,
    name: `Evento ${id}`,
    description: 'Descripción',
    location: 'Sala',
    startsAt,
    capacity,
  });
}

function buildUseCase(
  eventsWithCounts: Awaited<
    ReturnType<EventRepository['findAllWithActiveReservationCount']>
  >,
) {
  const eventRepository = {
    findAllWithActiveReservationCount: vi
      .fn()
      .mockResolvedValue(eventsWithCounts),
  };
  const clock = { now: () => NOW };
  return new ListEventsWithAvailabilityUseCase(
    eventRepository as unknown as EventRepository,
    clock as Clock,
  );
}

describe('ListEventsWithAvailabilityUseCase', () => {
  it('returns the availability of each event in the repository order', async () => {
    const pastEvent = buildEvent('past', new Date('2026-11-20T15:00:00Z'), 50);
    const futureEvent = buildEvent(
      'future',
      new Date('2026-12-10T15:00:00Z'),
      3,
    );
    const listEventsWithAvailability = buildUseCase([
      { event: pastEvent, activeReservationCount: 10 },
      { event: futureEvent, activeReservationCount: 1 },
    ]);

    const availabilities = await listEventsWithAvailability.execute();

    expect(
      availabilities.map(({ event, availableSeats, hasStarted }) => ({
        id: event.id,
        availableSeats,
        hasStarted,
      })),
    ).toEqual([
      { id: 'past', availableSeats: 40, hasStarted: true },
      { id: 'future', availableSeats: 2, hasStarted: false },
    ]);
  });

  it('returns an empty list when there are no events', async () => {
    await expect(buildUseCase([]).execute()).resolves.toEqual([]);
  });
});
