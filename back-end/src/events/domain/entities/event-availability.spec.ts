import { EventAvailability } from './event-availability.js';
import { Event } from './event.entity.js';

const STARTS_AT = new Date('2026-12-05T15:00:00.000Z');
const BEFORE_START = new Date('2026-12-01T15:00:00.000Z');

function buildEvent(capacity: number) {
  return new Event({
    id: 'event-1',
    name: 'Meetup de Front-end',
    description: 'Encuentro informal.',
    location: 'Terraza',
    startsAt: STARTS_AT,
    capacity,
  });
}

describe('EventAvailability', () => {
  it('subtracts the active reservations from the capacity', () => {
    const availability = new EventAvailability(buildEvent(3), 1, BEFORE_START);

    expect(availability.reservedSeats).toBe(1);
    expect(availability.availableSeats).toBe(2);
  });

  it('reports zero seats when the event is full', () => {
    expect(
      new EventAvailability(buildEvent(1), 1, BEFORE_START).availableSeats,
    ).toBe(0);
  });

  it('never reports negative seats, even with inconsistent data', () => {
    expect(
      new EventAvailability(buildEvent(1), 3, BEFORE_START).availableSeats,
    ).toBe(0);
  });

  it.each([
    [BEFORE_START, false],
    [STARTS_AT, true],
    [new Date('2026-12-06T15:00:00.000Z'), true],
  ])('at %s hasStarted is %s', (moment, expected) => {
    expect(new EventAvailability(buildEvent(3), 0, moment).hasStarted).toBe(
      expected,
    );
  });
});
