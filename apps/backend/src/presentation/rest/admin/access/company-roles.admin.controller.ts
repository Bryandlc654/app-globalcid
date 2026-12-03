import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CompanyRolePermissionsDto } from 'src/aplication/dtos/admin/access/company-role-permissions.dto';
import { PrismaCompanyRolesAdminRepository } from 'src/infrastructure/persistence/prisma/admin/access/company-roles.admin.repository';
import { AdminAuthorized } from 'src/presentation/rest/common/decorators/admin/require-permission.decorator';

/** Página "Roles de empresa" del Panel Admin (/settings/roles/empresa). */
@ApiTags('Panel - Admin - Roles de empresa')
@ApiBearerAuth('access-token')
@Controller('access/admin')
export class CompanyRolesAdminController {
  constructor(private readonly repository: PrismaCompanyRolesAdminRepository) {}

  @ApiOperation({ summary: 'Lista los roles de todas las empresas con sus permisos' })
  @AdminAuthorized('view_permissions')
  @Get('roles')
  listRoles() {
    return this.repository.listRoles();
  }

  @ApiOperation({ summary: 'Detalle de un rol de empresa' })
  @AdminAuthorized('view_permissions')
  @Get('roles/:id')
  getRole(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.repository.getRole(id);
  }

  @ApiOperation({ summary: 'Catálogo de permisos de empresa' })
  @AdminAuthorized('view_permissions')
  @Get('permissions/all')
  listPermissions() {
    return this.repository.listPermissions();
  }

  @ApiOperation({ summary: 'Asigna permisos a un rol de empresa' })
  @AdminAuthorized('manage_role_permissions')
  @Post('role/assign-permission')
  assign(@Body() body: CompanyRolePermissionsDto) {
    return this.repository.assignPermissions(body.roleId, body.permissionIds);
  }

  @ApiOperation({ summary: 'Quita permisos de un rol de empresa' })
  @AdminAuthorized('manage_role_permissions')
  @Delete('role/remove-permission')
  remove(@Body() body: CompanyRolePermissionsDto) {
    return this.repository.removePermissions(body.roleId, body.permissionIds);
  }
}
