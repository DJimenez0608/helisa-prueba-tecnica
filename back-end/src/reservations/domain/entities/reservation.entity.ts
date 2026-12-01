import type { Email } from '../../../users/domain/value-objects/email.js';
import type { ReservationStatus } from '../enums/reservation-status.enum.js';

export interface ReservationProps {
  id: string;
  eventId: string;
  attendeeName: string;
  attendeeEmail: Email;
  status: ReservationStatus;
  createdByUserId: string;
  createdAt: Date;
  cancelledAt: Date | null;
}

/** Lugar que el personal le asegura a un asistente en un evento. */
export class Reservation {
  readonly id: string;
  readonly eventId: string;
  readonly attendeeName: string;
  readonly attendeeEmail: Email;
  readonly status: ReservationStatus;
  readonly createdByUserId: string;
  readonly createdAt: Date;
  readonly cancelledAt: Date | null;

  constructor(props: ReservationProps) {
    this.id = props.id;
    this.eventId = props.eventId;
    this.attendeeName = props.attendeeName;
    this.attendeeEmail = props.attendeeEmail;
    this.status = props.status;
    this.createdByUserId = props.createdByUserId;
    this.createdAt = props.createdAt;
    this.cancelledAt = props.cancelledAt;
  }

  /** Compara nombres sin distinguir mayúsculas ni espacios alrededor. */
  isForAttendeeNamed(attendeeName: string): boolean {
    return (
      this.attendeeName.trim().toLowerCase() ===
      attendeeName.trim().toLowerCase()
    );
  }
}
