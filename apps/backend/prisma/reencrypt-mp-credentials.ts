/**
 * Vuelve a cifrar las credenciales de Mercado Pago guardadas en la BD
 * (DriverMPAccount y CompanyMPAccount: accessToken, refreshToken, publicKey)
 * cuando cambia MP_ENCRYPTION_KEY.
 *
 * Caso típico: el servidor no tenía MP_ENCRYPTION_KEY y los datos se cifraron
 * con la clave por defecto antigua 'supersecret'.
 *
 *   MP_ENCRYPTION_KEY_OLD=supersecret \
 *   MP_ENCRYPTION_KEY=<clave nueva> \
 *   pnpm --dir apps/backend run mp:reencrypt            # simulación, no escribe
 *   pnpm --dir apps/backend run mp:reencrypt -- --apply # aplica los cambios
 *
 * - Sin --apply solo informa lo que haría.
 * - Es idempotente: los valores que ya descifran con la clave nueva se saltan.
 * - Si un valor no descifra ni con la clave antigua ni con la nueva, se informa
 *   y NO se toca (habrá que volver a conectar esa cuenta de Mercado Pago).
 * - Todo se escribe en una transacción: o se actualiza todo o nada.
 * - Haz un respaldo de la BD antes de aplicar.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import {
  decryptWithKey,
  deriveMpKey,
  encryptWithKey,
  isMpEncryptedValue,
  mpEncryptionKeyProblem,
} from '../src/utils/companys/crypto-utils';

const FIELDS = ['accessToken', 'refreshToken', 'publicKey'] as const;
type Field = (typeof FIELDS)[number];
type Row = { id: string } & Record<Field, string>;

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta ${name}`);
  return value;
}

function tryDecrypt(value: string, key: Buffer): string | null {
  try {
    return decryptWithKey(value, key);
  } catch {
    return null;
  }
}

async function main() {
  const apply = process.argv.includes('--apply');
  const oldSecret = required('MP_ENCRYPTION_KEY_OLD');
  const newSecret = required('MP_ENCRYPTION_KEY');
  const problem = mpEncryptionKeyProblem(newSecret);
  if (problem) throw new Error(problem);
  if (oldSecret === newSecret) throw new Error('La clave antigua y la nueva son iguales.');

  const oldKey = deriveMpKey(oldSecret);
  const newKey = deriveMpKey(newSecret);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: required('DATABASE_URL') }),
  });

  try {
    const select = { id: true, accessToken: true, refreshToken: true, publicKey: true };
    const tables: { name: 'driverMPAccount' | 'companyMPAccount'; rows: Row[] }[] = [
      { name: 'driverMPAccount', rows: await prisma.driverMPAccount.findMany({ select }) },
      { name: 'companyMPAccount', rows: await prisma.companyMPAccount.findMany({ select }) },
    ];

    const updates: { table: (typeof tables)[number]['name']; id: string; data: Partial<Row> }[] =
      [];
    const unreadable: string[] = [];
    let alreadyNew = 0;

    for (const { name, rows } of tables) {
      for (const row of rows) {
        const data: Partial<Row> = {};
        for (const field of FIELDS) {
          const value = row[field];
          // Los vacíos (cuentas sin conectar) no están cifrados.
          if (!isMpEncryptedValue(value)) continue;
          if (tryDecrypt(value, newKey) !== null) {
            alreadyNew++;
            continue;
          }
          const plain = tryDecrypt(value, oldKey);
          if (plain === null) {
            unreadable.push(`${name} ${row.id} ${field}`);
            continue;
          }
          data[field] = encryptWithKey(plain, newKey);
        }
        if (Object.keys(data).length) updates.push({ table: name, id: row.id, data });
      }
    }

    console.log(`Registros a volver a cifrar: ${updates.length}`);
    console.log(`Valores que ya usan la clave nueva: ${alreadyNew}`);
    if (unreadable.length) {
      console.warn(
        `Valores que no descifran con ninguna de las dos claves (no se tocan; reconectar esas cuentas):\n  ${unreadable.join('\n  ')}`,
      );
    }

    if (!apply) {
      console.log('\nSimulación: no se escribió nada. Repite con --apply para aplicar.');
      return;
    }

    await prisma.$transaction(
      updates.map(({ table, id, data }) =>
        table === 'driverMPAccount'
          ? prisma.driverMPAccount.update({ where: { id }, data })
          : prisma.companyMPAccount.update({ where: { id }, data }),
      ),
    );
    console.log(`\nListo: ${updates.length} registros cifrados con la clave nueva.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
