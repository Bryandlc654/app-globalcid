import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseAdminAccessor } from 'src/infrastructure/firebase/firebase.provider';
import { GoogleAuthService } from 'src/infrastructure/services/auth/google-auth.service';
import {
  decrypt,
  decryptWithKey,
  deriveMpKey,
  encrypt,
  encryptWithKey,
  isMpEncryptedValue,
} from 'src/utils/companys/crypto-utils';
import { MP_ENV, requireMercadoPagoEnv } from './mercadopago.config';
import { validateEnvironment } from './validate-environment';

const JWT_SECRET = 'x'.repeat(40);
const config = (values: Record<string, string | undefined>) =>
  ({ get: (name: string) => values[name] }) as unknown as ConfigService;

describe('MP_ENCRYPTION_KEY', () => {
  const original = process.env.MP_ENCRYPTION_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.MP_ENCRYPTION_KEY;
    else process.env.MP_ENCRYPTION_KEY = original;
  });

  it('falla al cifrar si la variable no esta definida', () => {
    delete process.env.MP_ENCRYPTION_KEY;
    expect(() => encrypt('token')).toThrow(/Falta la variable de entorno MP_ENCRYPTION_KEY/);
  });

  it("rechaza la clave por defecto antigua 'supersecret'", () => {
    process.env.MP_ENCRYPTION_KEY = 'supersecret';
    expect(() => encrypt('token')).toThrow(/no puede ser 'supersecret'/);
    expect(() => decrypt('a:b:c')).toThrow(/no puede ser 'supersecret'/);
  });

  it('cifra y descifra con la clave configurada', () => {
    process.env.MP_ENCRYPTION_KEY = 'clave-de-prueba-suficientemente-larga-123';
    const encrypted = encrypt('APP_USR-token');
    expect(isMpEncryptedValue(encrypted)).toBe(true);
    expect(encrypted).not.toContain('APP_USR');
    expect(decrypt(encrypted)).toBe('APP_USR-token');
  });

  it('mantiene compatible el formato de los datos ya guardados', () => {
    // Los datos existentes se cifraron con scrypt(clave, "salt", 32); el
    // script de re-cifrado depende de poder leerlos con la clave antigua.
    const legacy = encryptWithKey('token-antiguo', deriveMpKey('supersecret'));
    expect(decryptWithKey(legacy, deriveMpKey('supersecret'))).toBe('token-antiguo');
    expect(() => decryptWithKey(legacy, deriveMpKey('otra-clave'))).toThrow();
  });

  it('no trata como cifrados los valores vacios de cuentas sin conectar', () => {
    expect(isMpEncryptedValue('')).toBe(false);
    expect(isMpEncryptedValue(null)).toBe(false);
  });
});

describe('validateEnvironment', () => {
  it('en produccion exige MP_ENCRYPTION_KEY', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'production', JWT_SECRET })).toThrow(
      /MP_ENCRYPTION_KEY/,
    );
    expect(() =>
      validateEnvironment({ NODE_ENV: 'production', JWT_SECRET, MP_ENCRYPTION_KEY: 'supersecret' }),
    ).toThrow(/supersecret/);
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET,
        MP_ENCRYPTION_KEY: 'k'.repeat(40),
      }),
    ).not.toThrow();
  });

  it('fuera de produccion arranca sin credenciales de terceros', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'development', JWT_SECRET })).not.toThrow();
  });

  it('sigue exigiendo JWT_SECRET', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'development' })).toThrow(/JWT_SECRET/);
  });
});

describe('credenciales de terceros perezosas', () => {
  it('GoogleAuthService se construye sin GOOGLE_CLIENT_ID y responde 503 al usarse', async () => {
    const service = new GoogleAuthService(config({}));
    await expect(service.verifyIdToken('id-token')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('Firebase Admin se construye sin service account y falla solo al usarse', () => {
    const accessor = new FirebaseAdminAccessor(config({}));
    expect(accessor.isConfigured()).toBe(false);
    expect(() => accessor.getApp()).toThrow(ServiceUnavailableException);
  });

  it('TOKEN_ACCESS_SUB se exige al usarse con un mensaje claro', () => {
    const original = process.env.TOKEN_ACCESS_SUB;
    delete process.env.TOKEN_ACCESS_SUB;
    try {
      expect(() => requireMercadoPagoEnv(MP_ENV.SUBSCRIPTIONS_ACCESS_TOKEN)).toThrow(
        /TOKEN_ACCESS_SUB/,
      );
    } finally {
      if (original !== undefined) process.env.TOKEN_ACCESS_SUB = original;
    }
  });
});
