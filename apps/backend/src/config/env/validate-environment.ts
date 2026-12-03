import { mpEncryptionKeyProblem } from 'src/utils/companys/crypto-utils';
import { validateJwtEnvironment } from './jwt-secret.config';

/**
 * Validación de variables al arrancar.
 *
 * Solo se exigen las que protegen datos de la propia plataforma. Las
 * credenciales de terceros (Google, Firebase, Mercado Pago) se leen al usarse,
 * para poder levantar desarrollo y pruebas sin cuentas reales.
 */
export function validateEnvironment(config: Record<string, unknown>): Record<string, unknown> {
  validateJwtEnvironment(config);

  // En producción no se arranca con las credenciales de MP sin cifrado seguro.
  // Fuera de producción solo falla la operación que cifra o descifra.
  if (config.NODE_ENV === 'production') {
    const problem = mpEncryptionKeyProblem(
      typeof config.MP_ENCRYPTION_KEY === 'string' ? config.MP_ENCRYPTION_KEY : undefined,
    );
    if (problem) throw new Error(problem);
  }

  return config;
}
