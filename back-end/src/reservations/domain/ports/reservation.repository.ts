import type { Email } from '../../../users/domain/value-objects/email.js';
import type { Reservation } from '../entities/reservation.entity.js';

export interface NewReservationData {
  eventId: string;
  attendeeName: string;
  attendeeEmail: Email;
  createdByUserId: string;
}

export interface ReservationListFilter {
  eventId?: string;
}

export abstract class ReservationRepository {
  /** Vigentes y canceladas, de la más reciente a la más antigua. */
  abstract findAllNewestFirst(
    filter: ReservationListFilter,
  ): Promise<Reservation[]>;

  abstract findActiveByEventAndAttendeeEmail(
    eventId: string,
    attendeeEmail: Email,
  ): Promise<Reservation | null>;

  abstract countActiveByEvent(eventId: string): Promise<number>;

  /**
   * Crea la reserva como vigente.
   * @throws AttendeeAlreadyHasReservationError si el correo ya tiene una reserva vigente en el evento.
   */
  abstract create(data: NewReservationData): Promise<Reservation>;

  /**
   * Bloquea la fila de la reserva hasta que termine la transacción en curso, para
   * que las cancelaciones y eliminaciones simultáneas se atiendan de a una.
   * Debe llamarse dentro de `TransactionRunner.runInTransaction`.
   */
  abstract findByIdLockingIt(id: string): Promise<Reservation | null>;

  /** Guarda el estado y la fecha de cancelación de la reserva. */
  abstract saveCancellation(reservation: Reservation): Promise<void>;

  abstract deleteById(id: string): Promise<void>;
}
