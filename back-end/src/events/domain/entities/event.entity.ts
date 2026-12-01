export interface EventProps {
  id: string;
  name: string;
  description: string;
  location: string;
  startsAt: Date;
  capacity: number;
}

/** Evento con cupo limitado al que el personal inscribe asistentes. */
export class Event {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly location: string;
  readonly startsAt: Date;
  readonly capacity: number;

  constructor(props: EventProps) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.location = props.location;
    this.startsAt = props.startsAt;
    this.capacity = props.capacity;
  }

  hasStartedAt(moment: Date): boolean {
    return this.startsAt.getTime() <= moment.getTime();
  }

  hasAvailableSeatsFor(activeReservationCount: number): boolean {
    return activeReservationCount < this.capacity;
  }
}
