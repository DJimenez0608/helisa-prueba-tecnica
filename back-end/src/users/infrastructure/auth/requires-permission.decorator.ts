import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../../../shared/infrastructure/http/error-response.dto.js';
import type { StaffPermission } from '../../domain/enums/staff-permission.enum.js';
import {
  REQUIRED_PERMISSION_KEY,
  StaffPermissionGuard,
} from './staff-permission.guard.js';

export function RequiresPermission(permission: StaffPermission) {
  return applyDecorators(
    SetMetadata(REQUIRED_PERMISSION_KEY, permission),
    UseGuards(StaffPermissionGuard),
    ApiForbiddenResponse({
      type: ErrorResponseDto,
      description: `Tu rol no tiene el permiso ${permission}.`,
    }),
  );
}
