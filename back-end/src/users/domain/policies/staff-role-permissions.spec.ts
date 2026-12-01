import { User } from '../entities/user.entity.js';
import { StaffPermission } from '../enums/staff-permission.enum.js';
import { StaffRole } from '../enums/staff-role.enum.js';
import { PermissionDeniedError } from '../errors/permission-denied.error.js';
import { Email } from '../value-objects/email.js';
import { StaffRolePermissions } from './staff-role-permissions.js';

const { ADMIN, MANAGER, VIEWER } = StaffRole;

describe('StaffRolePermissions', () => {
  it.each([
    [ADMIN, StaffPermission.VIEW_EVENTS, true],
    [ADMIN, StaffPermission.VIEW_RESERVATIONS, true],
    [ADMIN, StaffPermission.CREATE_RESERVATION, true],
    [ADMIN, StaffPermission.CANCEL_RESERVATION, true],
    [ADMIN, StaffPermission.DELETE_RESERVATION, true],
    [MANAGER, StaffPermission.VIEW_EVENTS, true],
    [MANAGER, StaffPermission.VIEW_RESERVATIONS, true],
    [MANAGER, StaffPermission.CREATE_RESERVATION, true],
    [MANAGER, StaffPermission.CANCEL_RESERVATION, true],
    [MANAGER, StaffPermission.DELETE_RESERVATION, false],
    [VIEWER, StaffPermission.VIEW_EVENTS, true],
    [VIEWER, StaffPermission.VIEW_RESERVATIONS, true],
    [VIEWER, StaffPermission.CREATE_RESERVATION, false],
    [VIEWER, StaffPermission.CANCEL_RESERVATION, false],
    [VIEWER, StaffPermission.DELETE_RESERVATION, false],
  ])('%s with %s is allowed: %s', (role, permission, expected) => {
    expect(StaffRolePermissions.allows(role, permission)).toBe(expected);
  });
});

describe('User.assertHasPermission', () => {
  function buildUserWithRole(role: StaffRole) {
    return new User({
      id: 'user-1',
      email: Email.create('staff@helisa.com'),
      fullName: 'Staff',
      role,
      createdAt: new Date(),
    });
  }

  it('rejects a VIEWER creating a reservation, explaining the role and the action', () => {
    const viewer = buildUserWithRole(VIEWER);

    expect(() =>
      viewer.assertHasPermission(StaffPermission.CREATE_RESERVATION),
    ).toThrow(
      expect.objectContaining({
        code: 'PERMISSION_DENIED',
        message: 'Tu rol (VIEWER) no permite crear una reserva.',
        details: { role: 'VIEWER', permission: 'CREATE_RESERVATION' },
      }),
    );
  });

  it('rejects a MANAGER deleting a reservation', () => {
    expect(() =>
      buildUserWithRole(MANAGER).assertHasPermission(
        StaffPermission.DELETE_RESERVATION,
      ),
    ).toThrow(PermissionDeniedError);
  });

  it.each(Object.values(StaffPermission))('lets an ADMIN %s', (permission) => {
    expect(() =>
      buildUserWithRole(ADMIN).assertHasPermission(permission),
    ).not.toThrow();
  });
});
