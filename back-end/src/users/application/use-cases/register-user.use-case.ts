import { Injectable } from '@nestjs/common';
import type { User } from '../../domain/entities/user.entity.js';
import { PasswordHashingService } from '../../domain/ports/password-hashing.service.js';
import { UserRepository } from '../../domain/ports/user.repository.js';
import { Email } from '../../domain/value-objects/email.js';

export interface RegisterUserCommand {
  email: string;
  fullName: string;
  password: string;
}

@Injectable()
export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHashingService: PasswordHashingService,
  ) {}

  async execute(command: RegisterUserCommand): Promise<User> {
    const email = Email.create(command.email);
    const passwordHash = await this.passwordHashingService.hash(
      command.password,
    );

    return this.userRepository.create({
      email,
      fullName: command.fullName.trim(),
      passwordHash,
    });
  }
}
