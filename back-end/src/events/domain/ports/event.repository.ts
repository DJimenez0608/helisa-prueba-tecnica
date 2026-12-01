import type { Event } from '../entities/event.entity.js';

export abstract class EventRepository {
  /**
   * Bloquea la fila del evento hasta que termine la transacción en curso, para
   * que las reservas simultáneas del mismo evento se atiendan de a una.
   * Debe llamarse dentro de `TransactionRunner.runInTransaction`.
   */
  abstract findByIdLockingItForReservation(id: string): Promise<Event | null>;
}
