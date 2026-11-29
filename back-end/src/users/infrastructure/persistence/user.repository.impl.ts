import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  isPostgresError,
  PostgresErrorCode,
} from '../../../shared/infrastructure/database/postgres-error-codes.js';
import type { User } from '../../domain/entities/user.entity.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-already-registered.error.js';
import type { Email } from '../../domain/value-objects/email.js';
import {
  NewUserData,
  UserCredentials,
  UserRepository,
} from '../../domain/ports/user.repository.js';
import { UserDataEntity } from './user.data-entity.js';
import { toUserDomainEntity } from './user.mapper.js';

@Injectable()
export class UserRepositoryImpl extends UserRepository {
  constructor(
    @InjectRepository(UserDataEntity)
    private readonly users: Repository<UserDataEntity>,
  ) {
    super();
  }

  async create(data: NewUserData): Promise<User> {
    try {
      const row = await this.users.save(
        this.users.create({ ...data, email: data.email.value }),
      );
      return toUserDomainEntity(row);
    } catch (error) {
      // Se inserta y se captura la violación del índice único en lugar de consultar
      // antes: así dos registros simultáneos con el mismo correo no pasan los dos.
      if (isPostgresError(error, PostgresErrorCode.UNIQUE_VIOLATION)) {
        throw new EmailAlreadyRegisteredError(data.email);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.users.findOneBy({ id });
    return row ? toUserDomainEntity(row) : null;
  }

  async findCredentialsByEmail(email: Email): Promise<UserCredentials | null> {
    const row = await this.users.findOneBy({ email: email.value });
    return row
      ? { user: toUserDomainEntity(row), passwordHash: row.passwordHash }
      : null;
  }
}
