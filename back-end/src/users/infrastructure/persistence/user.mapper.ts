import { User } from '../../domain/entities/user.entity.js';
import { Email } from '../../domain/value-objects/email.js';
import type { UserDataEntity } from './user.data-entity.js';

export function toUserDomainEntity(row: UserDataEntity): User {
  return new User({
    id: row.id,
    email: Email.create(row.email),
    fullName: row.fullName,
    createdAt: row.createdAt,
  });
}
