import type { Event } from '../entities/event.entity.js';

export interface EventWithActiveReservationCount {
  event: Event;
  activeReservationCount: number;
}

export abstract class EventRepository {
  /** Todos los eventos, ordenados por fecha de inicio y nombre, leídos en una sola consulta. */
  abstract findAllWithActiveReservationCount(): Promise<
    EventWithActiveReservationCount[]
  >;

  /**
   * Bloquea la fila del evento hasta que termine la transacción en curso, para
   * que las reservas simultáneas del mismo evento se atiendan de a una.
   * Debe llamarse dentro de `TransactionRunner.runInTransaction`.
   */
  abstract findByIdLockingItForReservation(id: string): Promise<Event | null>;
}
