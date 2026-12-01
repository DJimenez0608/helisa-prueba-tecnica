import { User } from '../../domain/entities/user.entity.js';
import { StaffRole } from '../../domain/enums/staff-role.enum.js';
import { Email } from '../../domain/value-objects/email.js';
import type { UserDataEntity } from './user.data-entity.js';

/** Un rol desconocido indica datos corruptos: se falla en lugar de adivinar permisos. */
export function toStaffRole(rawRole: string): StaffRole {
  const knownRoles: string[] = Object.values(StaffRole);
  if (!knownRoles.includes(rawRole)) {
    throw new Error(`Rol desconocido en la base de datos: ${rawRole}`);
  }
  return rawRole as StaffRole;
}

export function toUserDomainEntity(row: UserDataEntity): User {
  return new User({
    id: row.id,
    email: Email.create(row.email),
    fullName: row.fullName,
    role: toStaffRole(row.role),
    createdAt: row.createdAt,
  });
}
