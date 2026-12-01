import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User } from '../../domain/entities/user.entity.js';
import { StaffPermission } from '../../domain/enums/staff-permission.enum.js';
import { StaffRole } from '../../domain/enums/staff-role.enum.js';
import { PermissionDeniedError } from '../../domain/errors/permission-denied.error.js';
import { Email } from '../../domain/value-objects/email.js';
import { StaffPermissionGuard } from './staff-permission.guard.js';

function buildExecutionContext(user: User | null): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function buildGuard(requiredPermission: StaffPermission | undefined) {
  const reflector = new Reflector();
  vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(requiredPermission);
  return new StaffPermissionGuard(reflector);
}

const viewer = new User({
  id: 'user-1',
  email: Email.create('viewer@helisa.com'),
  fullName: 'Consultor',
  role: StaffRole.VIEWER,
  createdAt: new Date(),
});

describe('StaffPermissionGuard', () => {
  it('rejects a VIEWER on a route that requires CREATE_RESERVATION', () => {
    const guard = buildGuard(StaffPermission.CREATE_RESERVATION);

    expect(() => guard.canActivate(buildExecutionContext(viewer))).toThrow(
      PermissionDeniedError,
    );
  });

  it('lets a VIEWER into a route that requires VIEW_EVENTS', () => {
    const guard = buildGuard(StaffPermission.VIEW_EVENTS);

    expect(guard.canActivate(buildExecutionContext(viewer))).toBe(true);
  });

  it('denies when there is no authenticated user', () => {
    const guard = buildGuard(StaffPermission.VIEW_EVENTS);

    expect(guard.canActivate(buildExecutionContext(null))).toBe(false);
  });
});
