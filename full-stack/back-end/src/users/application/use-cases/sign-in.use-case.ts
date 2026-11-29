import { Injectable } from '@nestjs/common';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error.js';
import {
  AccessToken,
  AccessTokenIssuer,
} from '../../domain/ports/access-token-issuer.js';
import { PasswordHashingService } from '../../domain/ports/password-hashing.service.js';
import { UserRepository } from '../../domain/ports/user.repository.js';
import { Email } from '../../domain/value-objects/email.js';

export interface SignInCommand {
  email: string;
  password: string;
}

@Injectable()
export class SignInUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHashingService: PasswordHashingService,
    private readonly accessTokenIssuer: AccessTokenIssuer,
  ) {}

  async execute(command: SignInCommand): Promise<AccessToken> {
    const credentials = await this.userRepository.findCredentialsByEmail(
      Email.create(command.email),
    );

    // Se verifica la contraseña aunque el usuario no exista, para que la respuesta
    // tarde lo mismo en ambos casos y no revele qué correos están registrados.
    const passwordMatches = await this.passwordHashingService.matches(
      command.password,
      credentials?.passwordHash,
    );
    if (!credentials || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    return this.accessTokenIssuer.issueForUser(credentials.user.id);
  }
}
