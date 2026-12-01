import { StaffPermission } from '../enums/staff-permission.enum.js';
import { StaffRole } from '../enums/staff-role.enum.js';

const PERMISSIONS_BY_ROLE: Record<StaffRole, ReadonlySet<StaffPermission>> = {
  [StaffRole.ADMIN]: new Set([
    StaffPermission.VIEW_EVENTS,
    StaffPermission.VIEW_RESERVATIONS,
    StaffPermission.CREATE_RESERVATION,
    StaffPermission.CANCEL_RESERVATION,
    StaffPermission.DELETE_RESERVATION,
  ]),
  [StaffRole.MANAGER]: new Set([
    StaffPermission.VIEW_EVENTS,
    StaffPermission.VIEW_RESERVATIONS,
    StaffPermission.CREATE_RESERVATION,
    StaffPermission.CANCEL_RESERVATION,
  ]),
  [StaffRole.VIEWER]: new Set([
    StaffPermission.VIEW_EVENTS,
    StaffPermission.VIEW_RESERVATIONS,
  ]),
};

/** Matriz de qué puede hacer cada rol (Enunciado, HU-01). Lo que no está listado se niega. */
export class StaffRolePermissions {
  static allows(role: StaffRole, permission: StaffPermission): boolean {
    return PERMISSIONS_BY_ROLE[role]?.has(permission) ?? false;
  }
}
