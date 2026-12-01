import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { User } from '../../domain/entities/user.entity.js';
import type { StaffPermission } from '../../domain/enums/staff-permission.enum.js';

export const REQUIRED_PERMISSION_KEY = 'staff:required-permission';

/**
 * Se aplica con `@RequiresPermission()`. Al ser un guard de ruta, corre después
 * del guard global de autenticación, así que `request.user` ya está cargado
 * (desde la base de datos, con su rol actual). La matriz vive en el dominio.
 */
@Injectable()
export class StaffPermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<
      StaffPermission | undefined
    >(REQUIRED_PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredPermission) {
      return true;
    }

    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: User | null }>();
    if (!user) {
      return false;
    }
    user.assertHasPermission(requiredPermission);
    return true;
  }
}
