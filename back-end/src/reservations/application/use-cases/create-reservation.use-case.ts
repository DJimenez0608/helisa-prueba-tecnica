import { Injectable } from '@nestjs/common';
import { EventNotFoundError } from '../../../events/domain/errors/event-not-found.error.js';
import { EventRepository } from '../../../events/domain/ports/event.repository.js';
import { Clock } from '../../../shared/domain/ports/clock.js';
import { TransactionRunner } from '../../../shared/domain/ports/transaction-runner.js';
import { Email } from '../../../users/domain/value-objects/email.js';
import type { Reservation } from '../../domain/entities/reservation.entity.js';
import { AttendeeAlreadyHasReservationError } from '../../domain/errors/attendee-already-has-reservation.error.js';
import { EventAlreadyStartedError } from '../../domain/errors/event-already-started.error.js';
import { EventFullyBookedError } from '../../domain/errors/event-fully-booked.error.js';
import { ReservationRepository } from '../../domain/ports/reservation.repository.js';

export interface CreateReservationCommand {
  eventId: string;
  attendeeName: string;
  attendeeEmail: string;
  actorUserId: string;
}

export interface CreateReservationResult {
  reservation: Reservation;
  /** `false` cuando la solicitud repetía una reserva que ya existía. */
  created: boolean;
}

@Injectable()
export class CreateReservationUseCase {
  constructor(
    private readonly transactionRunner: TransactionRunner,
    private readonly eventRepository: EventRepository,
    private readonly reservationRepository: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    command: CreateReservationCommand,
  ): Promise<CreateReservationResult> {
    const attendeeEmail = Email.create(command.attendeeEmail);
    const attendeeName = command.attendeeName.trim();

    return this.transactionRunner.runInTransaction(async () => {
      const event = await this.eventRepository.findByIdLockingItForReservation(
        command.eventId,
      );
      if (!event) {
        throw new EventNotFoundError(command.eventId);
      }

      // Va antes de validar fecha y cupo: una solicitud repetida devuelve la
      // reserva original aunque el evento ya se haya llenado con ella.
      const activeReservationOfAttendee =
        await this.reservationRepository.findActiveByEventAndAttendeeEmail(
          event.id,
          attendeeEmail,
        );
      if (activeReservationOfAttendee) {
        if (!activeReservationOfAttendee.isForAttendeeNamed(attendeeName)) {
          throw new AttendeeAlreadyHasReservationError(
            event.id,
            attendeeEmail,
            activeReservationOfAttendee.id,
          );
        }
        return { reservation: activeReservationOfAttendee, created: false };
      }

      if (event.hasStartedAt(this.clock.now())) {
        throw new EventAlreadyStartedError(event.id, event.startsAt);
      }

      const activeReservationCount =
        await this.reservationRepository.countActiveByEvent(event.id);
      if (!event.hasAvailableSeatsFor(activeReservationCount)) {
        throw new EventFullyBookedError(event.id, event.capacity);
      }

      const reservation = await this.reservationRepository.create({
        eventId: event.id,
        attendeeName,
        attendeeEmail,
        createdByUserId: command.actorUserId,
      });
      return { reservation, created: true };
    });
  }
}
