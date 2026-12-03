import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Auditoría Staff (plan 2026-09-06, tarea 3): cada acción del enum se escribe
// en algún flujo y los metadatos nunca contienen secretos.
const root = join(__dirname);
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return path.endsWith('.ts') && !path.endsWith('.spec.ts') ? [path] : [];
  });
const sources = files(root).map((path) => readFileSync(path, 'utf8'));
const schema = readFileSync(join(root, '..', 'prisma', 'schema.prisma'), 'utf8');

const auditWrites = sources.flatMap((source) =>
  [...source.matchAll(/staffAuditLog\.create\(\{[\s\S]*?\n\s*\}\);|staffAuditLog\.create\(\{[^\n]*\}\);/g)].map(
    ([match]) => match,
  ),
);

describe('Auditoría Staff', () => {
  it('cada acción de StaffAuditAction se registra en algún flujo', () => {
    const enumBody = /enum StaffAuditAction \{([\s\S]*?)\}/.exec(schema)![1];
    const actions = enumBody.split(/\s+/).filter(Boolean);
    expect(actions.length).toBeGreaterThan(10);
    const used = sources.join('\n');
    for (const action of actions) {
      expect({ action, used: used.includes(`StaffAuditAction.${action}`) }).toEqual({ action, used: true });
    }
  });

  it('ninguna escritura de auditoría guarda contraseñas, códigos o tokens', () => {
    expect(auditWrites.length).toBeGreaterThanOrEqual(14);
    for (const write of auditWrites) {
      const metadata = /metadata:\s*([\s\S]*?)(,\s*ip_address|\n\s*\})/.exec(write)?.[1] ?? '';
      expect(metadata).not.toMatch(/password|passwd|code|token|secret|hash/i);
    }
  });
});
