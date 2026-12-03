import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { AdminJwtGuard } from '../../guards/admin/admin.guard';
import { AdminPermissionGuard } from '../../guards/admin/admin-permission.guard';

export const ADMIN_PERMISSION_KEY = 'admin_permission_key';
/** Uno o varios permisos; con varios basta con tener cualquiera de ellos. */
export const RequirePermissionAdmin = (permission: string | string[]) =>
  SetMetadata(ADMIN_PERMISSION_KEY, permission);

export const AdminAuthorized = (permission: string | string[]) =>
  applyDecorators(
    RequirePermissionAdmin(permission),
    UseGuards(AdminJwtGuard, AdminPermissionGuard),
  );
