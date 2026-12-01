import { Event } from '../../../events/domain/entities/event.entity.js';
import { EventNotFoundError } from '../../../events/domain/errors/event-not-found.error.js';
import type { EventRepository } from '../../../events/domain/ports/event.repository.js';
import type { Clock } from '../../../shared/domain/ports/clock.js';
import type { TransactionRunner } from '../../../shared/domain/ports/transaction-runner.js';
import { Email } from '../../../users/domain/value-objects/email.js';
import { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';
import { AttendeeAlreadyHasReservationError } from '../../domain/errors/attendee-already-has-reservation.error.js';
import { EventAlreadyStartedError } from '../../domain/errors/event-already-started.error.js';
import { EventFullyBookedError } from '../../domain/errors/event-fully-booked.error.js';
import type { ReservationRepository } from '../../domain/ports/reservation.repository.js';
import { CreateReservationUseCase } from './create-reservation.use-case.js';

const NOW = new Date('2026-12-01T15:00:00.000Z');
const TOMORROW = new Date('2026-12-02T15:00:00.000Z');

function buildEvent(overrides: Partial<{ startsAt: Date; capacity: number }>) {
  return new Event({
    id: 'event-1',
    name: 'Taller de NestJS avanzado',
    description: 'Taller práctico.',
    location: 'Sala 1',
    startsAt: overrides.startsAt ?? TOMORROW,
    capacity: overrides.capacity ?? 20,
  });
}

function buildReservation(attendeeName: string) {
  return new Reservation({
    id: 'reservation-1',
    eventId: 'event-1',
    attendeeName,
    attendeeEmail: Email.create('ana@correo.com'),
    status: ReservationStatus.ACTIVE,
    createdByUserId: 'user-1',
    createdAt: NOW,
    cancelledAt: null,
  });
}

function buildUseCase(options: {
  event: Event | null;
  activeReservationOfAttendee?: Reservation | null;
  activeReservationCount?: number;
}) {
  const transactionRunner = {
    runInTransaction: vi.fn((work: () => Promise<unknown>) => work()),
  };
  const eventRepository = {
    findByIdLockingItForReservation: vi.fn().mockResolvedValue(options.event),
  };
  const reservationRepository = {
    findActiveByEventAndAttendeeEmail: vi
      .fn()
      .mockResolvedValue(options.activeReservationOfAttendee ?? null),
    countActiveByEvent: vi
      .fn()
      .mockResolvedValue(options.activeReservationCount ?? 0),
    create: vi.fn().mockResolvedValue(buildReservation('Ana Pérez')),
  };
  const clock = { now: () => NOW };
  const createReservationUseCase = new CreateReservationUseCase(
    transactionRunner as unknown as TransactionRunner,
    eventRepository as unknown as EventRepository,
    reservationRepository as unknown as ReservationRepository,
    clock as Clock,
  );
  return { createReservationUseCase, transactionRunner, reservationRepository };
}

const COMMAND = {
  eventId: 'event-1',
  attendeeName: '  Ana Pérez ',
  attendeeEmail: ' Ana@Correo.com ',
  actorUserId: 'user-1',
};

describe('CreateReservationUseCase', () => {
  it('creates an active reservation with the normalized attendee data inside a transaction', async () => {
    const {
      createReservationUseCase,
      transactionRunner,
      reservationRepository,
    } = buildUseCase({ event: buildEvent({}) });

    const result = await createReservationUseCase.execute(COMMAND);

    expect(transactionRunner.runInTransaction).toHaveBeenCalledOnce();
    expect(reservationRepository.create).toHaveBeenCalledWith({
      eventId: 'event-1',
      attendeeName: 'Ana Pérez',
      attendeeEmail: Email.create('ana@correo.com'),
      createdByUserId: 'user-1',
    });
    expect(result.created).toBe(true);
  });

  it('rejects an event that does not exist', async () => {
    const { createReservationUseCase, reservationRepository } = buildUseCase({
      event: null,
    });

    await expect(createReservationUseCase.execute(COMMAND)).rejects.toThrow(
      EventNotFoundError,
    );
    expect(reservationRepository.create).not.toHaveBeenCalled();
  });

  it.each([
    ['already started', NOW],
    ['already happened', new Date('2026-11-01T15:00:00.000Z')],
  ])('rejects an event that %s', async (_description, startsAt) => {
    const { createReservationUseCase, reservationRepository } = buildUseCase({
      event: buildEvent({ startsAt }),
    });

    await expect(createReservationUseCase.execute(COMMAND)).rejects.toThrow(
      EventAlreadyStartedError,
    );
    expect(reservationRepository.create).not.toHaveBeenCalled();
  });

  it('rejects an event without available seats', async () => {
    const { createReservationUseCase, reservationRepository } = buildUseCase({
      event: buildEvent({ capacity: 1 }),
      activeReservationCount: 1,
    });

    await expect(createReservationUseCase.execute(COMMAND)).rejects.toThrow(
      EventFullyBookedError,
    );
    expect(reservationRepository.create).not.toHaveBeenCalled();
  });

  it('returns the existing reservation for a repeated request, even if the event is now full', async () => {
    const existingReservation = buildReservation('ana pérez');
    const { createReservationUseCase, reservationRepository } = buildUseCase({
      event: buildEvent({ capacity: 1 }),
      activeReservationOfAttendee: existingReservation,
      activeReservationCount: 1,
    });

    const result = await createReservationUseCase.execute(COMMAND);

    expect(result).toEqual({
      reservation: existingReservation,
      created: false,
    });
    expect(reservationRepository.create).not.toHaveBeenCalled();
  });

  it('rejects an email that already has an active reservation under another name', async () => {
    const { createReservationUseCase, reservationRepository } = buildUseCase({
      event: buildEvent({}),
      activeReservationOfAttendee: buildReservation('Otra Persona'),
    });

    await expect(createReservationUseCase.execute(COMMAND)).rejects.toThrow(
      AttendeeAlreadyHasReservationError,
    );
    expect(reservationRepository.create).not.toHaveBeenCalled();
  });
});
