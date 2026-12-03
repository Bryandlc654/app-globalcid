/**
 * Cifrado de las credenciales de Mercado Pago (cuentas conectadas de empresas
 * y conductores) que se guardan en la BD. AES-256-GCM con la clave derivada
 * de MP_ENCRYPTION_KEY.
 *
 * Formato guardado: `iv:cifrado:authTag` (hex).
 *
 * MP_ENCRYPTION_KEY es OBLIGATORIA: antes se usaba 'supersecret' si faltaba,
 * con lo que las credenciales quedaban cifradas con una clave pública. Para
 * migrar datos cifrados con otra clave, ver prisma/reencrypt-mp-credentials.ts.
 */
import * as crypto from 'crypto';

const ALGO = 'aes-256-gcm';
/** Clave insegura que se usaba por defecto. Se rechaza explícitamente. */
export const LEGACY_DEFAULT_MP_KEY = 'supersecret';
export const MP_ENCRYPTION_KEY_MIN_LENGTH = 32;

const derivedKeys = new Map<string, Buffer>();

/** Deriva la clave AES desde un secreto (misma derivación que los datos existentes). */
export function deriveMpKey(secret: string): Buffer {
  let key = derivedKeys.get(secret);
  if (!key) {
    key = crypto.scryptSync(secret, 'salt', 32);
    derivedKeys.set(secret, key);
  }
  return key;
}

/** Devuelve un mensaje de error si el secreto no es aceptable, o null si lo es. */
export function mpEncryptionKeyProblem(secret: string | undefined): string | null {
  const value = secret?.trim();
  if (!value) {
    return 'Falta la variable de entorno MP_ENCRYPTION_KEY (cifra las credenciales de Mercado Pago guardadas en la BD).';
  }
  if (value === LEGACY_DEFAULT_MP_KEY) {
    return "MP_ENCRYPTION_KEY no puede ser 'supersecret': es la clave por defecto antigua y es pública. Genera una nueva y vuelve a cifrar los datos con prisma/reencrypt-mp-credentials.ts.";
  }
  return null;
}

function currentKey(): Buffer {
  const secret = process.env.MP_ENCRYPTION_KEY;
  const problem = mpEncryptionKeyProblem(secret);
  if (problem) throw new Error(problem);
  return deriveMpKey(secret!.trim());
}

export function encryptWithKey(text: string, key: Buffer): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${encrypted.toString('hex')}:${authTag.toString('hex')}`;
}

export function decryptWithKey(encrypted: string, key: Buffer): string {
  const [ivHex, encryptedHex, authTagHex] = encrypted.split(':');
  const decipher = crypto.createDecipheriv(ALGO, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/** true si el valor tiene el formato `iv:cifrado:authTag` (los vacíos no se cifran). */
export function isMpEncryptedValue(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[0-9a-f]{32}:[0-9a-f]*:[0-9a-f]{32}$/i.test(value);
}

export function encrypt(text: string): string {
  return encryptWithKey(text, currentKey());
}

export function decrypt(encrypted: string): string {
  return decryptWithKey(encrypted, currentKey());
}
