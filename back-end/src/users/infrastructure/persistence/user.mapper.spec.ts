import { StaffRole } from '../../domain/enums/staff-role.enum.js';
import type { UserDataEntity } from './user.data-entity.js';
import { toUserDomainEntity } from './user.mapper.js';

function buildRow(role: string): UserDataEntity {
  return {
    id: 'user-1',
    email: 'manager@helisa.com',
    fullName: 'Coordinador de eventos',
    passwordHash: 'hash',
    role,
    createdAt: new Date(),
  };
}

describe('toUserDomainEntity', () => {
  it('maps the stored role to a StaffRole', () => {
    expect(toUserDomainEntity(buildRow('MANAGER')).role).toBe(
      StaffRole.MANAGER,
    );
  });

  it('fails on an unknown role instead of guessing permissions', () => {
    expect(() => toUserDomainEntity(buildRow('SUPERADMIN'))).toThrow();
  });
});
