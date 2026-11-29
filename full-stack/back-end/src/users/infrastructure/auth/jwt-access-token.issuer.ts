import { Injectable } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import {
  AccessToken,
  AccessTokenIssuer,
} from '../../domain/ports/access-token-issuer.js';

/** Firma el JWT con las opciones `accessToken` de `AuthenticationModule` (app.module.ts). */
@Injectable()
export class JwtAccessTokenIssuer extends AccessTokenIssuer {
  constructor(private readonly tokenService: TokenService) {
    super();
  }

  async issueForUser(userId: string): Promise<AccessToken> {
    const { accessToken, expiresIn } = await this.tokenService.issue(userId, {
      method: 'password',
    });
    return { accessToken, expiresIn };
  }
}
