import { DomainErrorType } from '../../../shared/domain/errors/domain-error-type.js';
import { DomainError } from '../../../shared/domain/errors/domain.error.js';
import { StaffPermission } from '../enums/staff-permission.enum.js';
import type { StaffRole } from '../enums/staff-role.enum.js';

const ACTION_DESCRIPTION_BY_PERMISSION: Record<StaffPermission, string> = {
  [StaffPermission.VIEW_EVENTS]: 'ver los eventos',
  [StaffPermission.VIEW_RESERVATIONS]: 'ver las reservas',
  [StaffPermission.CREATE_RESERVATION]: 'crear una reserva',
  [StaffPermission.CANCEL_RESERVATION]: 'cancelar una reserva',
  [StaffPermission.DELETE_RESERVATION]: 'eliminar una reserva',
};

export class PermissionDeniedError extends DomainError {
  readonly type = DomainErrorType.FORBIDDEN;
  readonly code = 'PERMISSION_DENIED';

  constructor(role: StaffRole, permission: StaffPermission) {
    super(
      `Tu rol (${role}) no permite ${ACTION_DESCRIPTION_BY_PERMISSION[permission]}.`,
      { role, permission },
    );
  }
}
