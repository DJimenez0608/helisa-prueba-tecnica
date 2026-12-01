import { ApiProperty } from '@nestjs/swagger';
import type { Reservation } from '../../domain/entities/reservation.entity.js';
import { ReservationStatus } from '../../domain/enums/reservation-status.enum.js';

export class ReservationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  eventId: string;

  @ApiProperty({ example: 'Ana Pérez' })
  attendeeName: string;

  @ApiProperty({ example: 'ana.perez@correo.com' })
  attendeeEmail: string;

  @ApiProperty({ enum: ReservationStatus, example: ReservationStatus.ACTIVE })
  status: ReservationStatus;

  @ApiProperty({
    format: 'uuid',
    description: 'Usuario que registró la reserva.',
  })
  createdByUserId: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ nullable: true, type: Date })
  cancelledAt: Date | null;

  static fromReservation(reservation: Reservation): ReservationResponseDto {
    const response = new ReservationResponseDto();
    response.id = reservation.id;
    response.eventId = reservation.eventId;
    response.attendeeName = reservation.attendeeName;
    response.attendeeEmail = reservation.attendeeEmail.value;
    response.status = reservation.status;
    response.createdByUserId = reservation.createdByUserId;
    response.createdAt = reservation.createdAt;
    response.cancelledAt = reservation.cancelledAt;
    return response;
  }
}
