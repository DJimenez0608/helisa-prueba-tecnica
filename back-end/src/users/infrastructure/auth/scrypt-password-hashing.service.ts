import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PasswordHashingService } from '../../domain/ports/password-hashing.service.js';

/** Adaptador sobre el `PasswordHasher` (scrypt) de `@nestjs/authentication`. */
@Injectable()
export class ScryptPasswordHashingService extends PasswordHashingService {
  constructor(private readonly passwordHasher: PasswordHasher) {
    super();
  }

  hash(plainPassword: string): Promise<string> {
    return this.passwordHasher.hash(plainPassword);
  }

  matches(
    plainPassword: string,
    passwordHash: string | null | undefined,
  ): Promise<boolean> {
    return this.passwordHasher.verify(plainPassword, passwordHash);
  }
}
