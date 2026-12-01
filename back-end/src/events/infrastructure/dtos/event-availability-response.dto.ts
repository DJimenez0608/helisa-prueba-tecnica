import { ApiProperty } from '@nestjs/swagger';
import type { EventAvailability } from '../../domain/entities/event-availability.js';

export class EventAvailabilityResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Taller de NestJS avanzado' })
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ example: 'Sala de capacitación 1' })
  location: string;

  @ApiProperty()
  startsAt: Date;

  @ApiProperty({ example: 20, description: 'Cupo total.' })
  capacity: number;

  @ApiProperty({ example: 5, description: 'Reservas vigentes.' })
  reservedSeats: number;

  @ApiProperty({ example: 15, description: 'Lugares libres.' })
  availableSeats: number;

  @ApiProperty({
    description: 'El evento ya empezó: no acepta reservas nuevas.',
  })
  hasStarted: boolean;

  static fromEventAvailability(
    availability: EventAvailability,
  ): EventAvailabilityResponseDto {
    const { event } = availability;
    const response = new EventAvailabilityResponseDto();
    response.id = event.id;
    response.name = event.name;
    response.description = event.description;
    response.location = event.location;
    response.startsAt = event.startsAt;
    response.capacity = event.capacity;
    response.reservedSeats = availability.reservedSeats;
    response.availableSeats = availability.availableSeats;
    response.hasStarted = availability.hasStarted;
    return response;
  }
}
