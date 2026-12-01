import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class ListReservationsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Devuelve solo las reservas de este evento.',
  })
  @IsOptional()
  @IsUUID()
  eventId?: string;
}
