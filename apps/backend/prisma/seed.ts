/**
 * Seed único del backend (`pnpm --dir apps/backend run seed` o `prisma db seed`).
 *
 * Es idempotente: se puede ejecutar varias veces sin duplicar datos.
 *
 * 1. Roles Staff protegidos: "Administrador" (master) y "Suspendido".
 * 2. Catálogo RBAC del panel admin (módulos + permisos) asignado completo a "Administrador".
 * 3. Usuario master inicial del panel admin, si se definen
 *    SEED_MASTER_EMAIL y SEED_MASTER_PASSWORD (y opcionalmente SEED_MASTER_FIRST_NAME,
 *    SEED_MASTER_LAST_NAME). Si la cuenta ya existe no se cambia su contraseña,
 *    salvo con SEED_MASTER_RESET_PASSWORD=true.
 *
 * No se cargan datos de negocio (rutas, tarifas, planes, paquetes de créditos ni
 * credenciales de pasarelas): se configuran desde el panel admin para no fijar
 * precios o cuentas reales en el código.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '../generated/prisma/client';
import { seedAdminStaffRbacPermissions } from './seed-admin-staff-rbac-permissions';

const MASTER_ROLE = 'Administrador';
const SUSPENDED_ROLE = 'Suspendido';
const MIN_PASSWORD_LENGTH = 12;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL es obligatorio para ejecutar el seed');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function seedProtectedStaffRoles() {
  await prisma.staffRole.upsert({
    where: { name: MASTER_ROLE },
    update: { isActive: true },
    create: {
      name: MASTER_ROLE,
      description: 'Rol master del panel admin con todos los permisos.',
      isActive: true,
    },
  });

  await prisma.staffRole.upsert({
    where: { name: SUSPENDED_ROLE },
    update: { isActive: true },
    create: {
      name: SUSPENDED_ROLE,
      description:
        'Rol técnico para administradores Staff suspendidos sin permisos asignados.',
      isActive: true,
    },
  });
}

async function seedMasterAccount(): Promise<string> {
  const email = process.env.SEED_MASTER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_MASTER_PASSWORD;

  if (!email || !password) {
    return 'omitido (define SEED_MASTER_EMAIL y SEED_MASTER_PASSWORD para crearlo)';
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `SEED_MASTER_PASSWORD debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
    );
  }

  const role = await prisma.staffRole.findUniqueOrThrow({
    where: { name: MASTER_ROLE },
    select: { id: true },
  });

  const existing = await prisma.staffAccount.findUnique({
    where: { email },
    select: { id: true, staffUserId: true },
  });

  if (existing) {
    const resetPassword = process.env.SEED_MASTER_RESET_PASSWORD === 'true';

    if (existing.staffUserId) {
      await prisma.staffUser.update({
        where: { id: existing.staffUserId },
        data: { staffRoleId: role.id },
      });
    } else {
      const staffUser = await prisma.staffUser.create({
        data: {
          firstName: process.env.SEED_MASTER_FIRST_NAME?.trim() || 'Administrador',
          lastName: process.env.SEED_MASTER_LAST_NAME?.trim() || 'GLOBALCID',
          staffRoleId: role.id,
        },
        select: { id: true },
      });
      await prisma.staffAccount.update({
        where: { id: existing.id },
        data: { staffUserId: staffUser.id },
      });
    }

    await prisma.staffAccount.update({
      where: { id: existing.id },
      data: {
        status: 'Active',
        ...(resetPassword
          ? {
              password: await bcrypt.hash(password, 10),
              failedLoginAttempts: 0,
              lockUntil: null,
            }
          : {}),
      },
    });

    return resetPassword
      ? `actualizado (${email}, contraseña restablecida)`
      : `ya existía (${email}); contraseña sin cambios`;
  }

  await prisma.staffUser.create({
    data: {
      firstName: process.env.SEED_MASTER_FIRST_NAME?.trim() || 'Administrador',
      lastName: process.env.SEED_MASTER_LAST_NAME?.trim() || 'GLOBALCID',
      staffRoleId: role.id,
      accounts: {
        create: {
          email,
          password: await bcrypt.hash(password, 10),
          status: 'Active',
        },
      },
    },
  });

  return `creado (${email})`;
}

async function main() {
  await seedProtectedStaffRoles();
  const rbac = await seedAdminStaffRbacPermissions(prisma);
  const master = await seedMasterAccount();

  console.log('Seed completado:');
  console.log(`  - Roles Staff: ${MASTER_ROLE}, ${SUSPENDED_ROLE}`);
  console.log(
    `  - RBAC: ${rbac.modules} módulos y ${rbac.permissions} permisos asignados a ${rbac.role}`,
  );
  console.log(`  - Usuario master: ${master}`);
}

main()
  .catch((error: unknown) => {
    console.error(
      error instanceof Error ? `Error en el seed: ${error.message}` : 'Error desconocido en el seed',
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
