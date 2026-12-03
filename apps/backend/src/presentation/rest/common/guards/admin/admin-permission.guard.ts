import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ADMIN_PERMISSION_KEY } from '../../decorators/admin/require-permission.decorator';
import { AdminAuthContext } from './admin-auth-context';

@Injectable()
export class AdminPermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<
      string | string[] | undefined
    >(ADMIN_PERMISSION_KEY, [context.getHandler(), context.getClass()]);

    const anyOf = [requiredPermission ?? []].flat();
    if (anyOf.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: AdminAuthContext;
    }>();

    const granted = request.user?.permissions ?? [];
    if (!anyOf.some((permission) => granted.includes(permission))) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'No tienes permisos para realizar esta acción.',
      });
    }

    return true;
  }
}
