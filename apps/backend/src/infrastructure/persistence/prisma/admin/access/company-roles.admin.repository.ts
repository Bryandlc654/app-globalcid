import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from 'src/lib/prisma';

const roleSelect = {
  id: true,
  name: true,
  isSystem: true,
  company: { select: { id: true, name: true, publicData: { select: { logoUrl: true } } } },
  permissions: {
    select: { permission: { select: { id: true, key: true, companyId: true } } },
    orderBy: { permission: { key: 'asc' } },
  },
} as const;

/** Roles y permisos de las empresas (Panel Bus), administrados desde el Panel Admin. */
@Injectable()
export class PrismaCompanyRolesAdminRepository {
  listRoles() {
    return prisma.companyRole.findMany({
      select: roleSelect,
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
  }

  async getRole(id: string) {
    const role = await prisma.companyRole.findUnique({ where: { id }, select: roleSelect });
    if (!role) throw new NotFoundException('Rol de empresa no encontrado.');
    return role;
  }

  listPermissions() {
    return prisma.companyPermission.findMany({
      select: { id: true, key: true },
      orderBy: { key: 'asc' },
    });
  }

  /**
   * Comprueba que el rol exista y que todos los permisos existan y sean
   * globales o de la misma empresa que el rol.
   */
  private async assertAssignable(roleId: string, permissionIds: string[]) {
    const role = await prisma.companyRole.findUnique({
      where: { id: roleId },
      select: { companyId: true },
    });
    if (!role) throw new NotFoundException('Rol de empresa no encontrado.');

    const permissions = await prisma.companyPermission.findMany({
      where: { id: { in: permissionIds } },
      select: { id: true, companyId: true },
    });
    if (permissions.length !== permissionIds.length) {
      throw new BadRequestException('Alguno de los permisos no existe.');
    }
    if (permissions.some(p => p.companyId !== null && p.companyId !== role.companyId)) {
      throw new BadRequestException('Alguno de los permisos pertenece a otra empresa.');
    }
  }

  async assignPermissions(roleId: string, permissionIds: string[]) {
    await this.assertAssignable(roleId, permissionIds);
    const { count } = await prisma.companyRolePermission.createMany({
      data: permissionIds.map(permissionId => ({ roleId, permissionId })),
      skipDuplicates: true,
    });
    return { assigned: count, role: await this.getRole(roleId) };
  }

  async removePermissions(roleId: string, permissionIds: string[]) {
    await this.getRole(roleId);
    const { count } = await prisma.companyRolePermission.deleteMany({
      where: { roleId, permissionId: { in: permissionIds } },
    });
    return { removed: count, role: await this.getRole(roleId) };
  }
}
