import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Forma única de todas las respuestas de error de la API. */
export class ErrorResponseDto {
  @ApiProperty({ example: 409 })
  statusCode: number;

  @ApiProperty({
    example: 'EMAIL_ALREADY_REGISTERED',
    description:
      'Identificador estable del error, pensado para que el front-end reaccione a él.',
  })
  code: string;

  @ApiProperty({ example: 'Ya existe un usuario registrado con ese correo.' })
  message: string;

  @ApiPropertyOptional({
    example: { email: 'admin@helisa.com' },
    description: 'Información adicional del error, cuando la hay.',
  })
  details?: Record<string, unknown>;

  @ApiProperty({ example: '/auth/register' })
  path: string;

  @ApiProperty({ example: '2026-11-28T15:00:00.000Z' })
  timestamp: string;
}
