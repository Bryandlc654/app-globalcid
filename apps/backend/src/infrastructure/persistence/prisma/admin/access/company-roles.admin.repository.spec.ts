const prismaMock = {
  companyRole: { findUnique: jest.fn() },
  companyPermission: { findMany: jest.fn() },
  companyRolePermission: { createMany: jest.fn(), deleteMany: jest.fn() },
};
jest.mock('src/lib/prisma', () => ({ prisma: prismaMock }));

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaCompanyRolesAdminRepository } from './company-roles.admin.repository';

describe('PrismaCompanyRolesAdminRepository: asignar permisos', () => {
  const repo = new PrismaCompanyRolesAdminRepository();

  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock.companyRole.findUnique.mockResolvedValue({ id: 'role-1', companyId: 'company-A' });
    prismaMock.companyRolePermission.createMany.mockResolvedValue({ count: 2 });
  });

  it('asigna permisos globales y de la misma empresa', async () => {
    prismaMock.companyPermission.findMany.mockResolvedValue([
      { id: 'p1', companyId: null },
      { id: 'p2', companyId: 'company-A' },
    ]);
    const result = await repo.assignPermissions('role-1', ['p1', 'p2']);
    expect(result.assigned).toBe(2);
    expect(prismaMock.companyRolePermission.createMany).toHaveBeenCalledWith({
      data: [
        { roleId: 'role-1', permissionId: 'p1' },
        { roleId: 'role-1', permissionId: 'p2' },
      ],
      skipDuplicates: true,
    });
  });

  it('rechaza permisos de otra empresa', async () => {
    prismaMock.companyPermission.findMany.mockResolvedValue([{ id: 'p9', companyId: 'company-B' }]);
    await expect(repo.assignPermissions('role-1', ['p9'])).rejects.toBeInstanceOf(BadRequestException);
    expect(prismaMock.companyRolePermission.createMany).not.toHaveBeenCalled();
  });

  it('rechaza permisos inexistentes y roles inexistentes', async () => {
    prismaMock.companyPermission.findMany.mockResolvedValue([]);
    await expect(repo.assignPermissions('role-1', ['nope'])).rejects.toBeInstanceOf(BadRequestException);

    prismaMock.companyRole.findUnique.mockResolvedValue(null);
    await expect(repo.assignPermissions('role-x', ['p1'])).rejects.toBeInstanceOf(NotFoundException);
  });
});
