import type { Event } from './event.entity.js';

/** Foto de la disponibilidad de un evento en un momento dado. */
export class EventAvailability {
  readonly reservedSeats: number;
  readonly availableSeats: number;
  readonly hasStarted: boolean;

  constructor(
    readonly event: Event,
    activeReservationCount: number,
    moment: Date,
  ) {
    this.reservedSeats = activeReservationCount;
    // HU-03 impide superar el cupo; si los datos llegaran así, no se muestran lugares negativos.
    this.availableSeats = Math.max(0, event.capacity - activeReservationCount);
    this.hasStarted = event.hasStartedAt(moment);
  }
}
