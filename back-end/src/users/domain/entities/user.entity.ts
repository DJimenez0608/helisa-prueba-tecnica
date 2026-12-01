import type { StaffPermission } from '../enums/staff-permission.enum.js';
import type { StaffRole } from '../enums/staff-role.enum.js';
import { PermissionDeniedError } from '../errors/permission-denied.error.js';
import { StaffRolePermissions } from '../policies/staff-role-permissions.js';
import type { Email } from '../value-objects/email.js';

export interface UserProps {
  id: string;
  email: Email;
  fullName: string;
  role: StaffRole;
  createdAt: Date;
}

/** Usuario del personal interno que opera el sistema. */
export class User {
  readonly id: string;
  readonly email: Email;
  readonly fullName: string;
  readonly role: StaffRole;
  readonly createdAt: Date;

  constructor(props: UserProps) {
    this.id = props.id;
    this.email = props.email;
    this.fullName = props.fullName;
    this.role = props.role;
    this.createdAt = props.createdAt;
  }

  hasPermission(permission: StaffPermission): boolean {
    return StaffRolePermissions.allows(this.role, permission);
  }

  /** @throws PermissionDeniedError si el rol del usuario no incluye el permiso. */
  assertHasPermission(permission: StaffPermission): void {
    if (!this.hasPermission(permission)) {
      throw new PermissionDeniedError(this.role, permission);
    }
  }
}
