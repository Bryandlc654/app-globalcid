import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminPermissionGuard } from './admin-permission.guard';

const contextFor = (required: string | string[] | undefined, permissions: string[]) => {
  const reflector = { getAllAndOverride: () => required } as unknown as Reflector;
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user: { permissions } }) }),
  } as any;
  return { guard: new AdminPermissionGuard(reflector), context };
};

describe('AdminPermissionGuard', () => {
  it('con un permiso exige ese permiso', () => {
    const ok = contextFor('view_admin', ['view_admin']);
    expect(ok.guard.canActivate(ok.context)).toBe(true);
    const ko = contextFor('view_admin', ['add_admin']);
    expect(() => ko.guard.canActivate(ko.context)).toThrow(ForbiddenException);
  });

  it('con varios basta cualquiera (catálogo de roles para el alta con add_admin)', () => {
    const anyOf = ['view_admin', 'add_admin', 'view_permissions'];
    const ok = contextFor(anyOf, ['add_admin']);
    expect(ok.guard.canActivate(ok.context)).toBe(true);
    const ko = contextFor(anyOf, ['view_dashboard']);
    expect(() => ko.guard.canActivate(ko.context)).toThrow(ForbiddenException);
  });
});
