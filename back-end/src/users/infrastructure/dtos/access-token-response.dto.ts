import { ApiProperty } from '@nestjs/swagger';
import type { AccessToken } from '../../domain/ports/access-token-issuer.js';

export class AccessTokenResponseDto {
  @ApiProperty({
    description:
      'JWT para enviar en el encabezado Authorization: Bearer <token>.',
  })
  accessToken: string;

  @ApiProperty({
    example: 28800,
    description: 'Segundos que faltan para que el token expire.',
  })
  expiresIn: number;

  static fromAccessToken(token: AccessToken): AccessTokenResponseDto {
    const response = new AccessTokenResponseDto();
    response.accessToken = token.accessToken;
    response.expiresIn = token.expiresIn;
    return response;
  }
}
