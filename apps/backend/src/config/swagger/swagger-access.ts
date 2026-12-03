import { timingSafeEqual } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

export type SwaggerAccess =
  | { enabled: false; reason: string }
  | { enabled: true; basicAuth?: { user: string; password: string } };

/**
 * Swagger (/api-docs) expone el mapa completo de la API.
 * - Fuera de producción: activo salvo SWAGGER_ENABLED=false.
 * - En producción: desactivado salvo SWAGGER_ENABLED=true, y entonces exige
 *   SWAGGER_USER y SWAGGER_PASSWORD (auth básica). Sin ellas no se publica.
 */
export function resolveSwaggerAccess(env: NodeJS.ProcessEnv): SwaggerAccess {
  const flag = env.SWAGGER_ENABLED?.trim().toLowerCase();
  const production = env.NODE_ENV === 'production';

  if (flag === 'false') return { enabled: false, reason: 'SWAGGER_ENABLED=false' };
  if (!production) return { enabled: true };
  if (flag !== 'true') return { enabled: false, reason: 'producción sin SWAGGER_ENABLED=true' };

  const user = env.SWAGGER_USER?.trim();
  const password = env.SWAGGER_PASSWORD?.trim();
  if (!user || !password) {
    return { enabled: false, reason: 'faltan SWAGGER_USER y SWAGGER_PASSWORD' };
  }
  return { enabled: true, basicAuth: { user, password } };
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function swaggerBasicAuth(credentials: { user: string; password: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    if (header.startsWith('Basic ')) {
      const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
      const separator = decoded.indexOf(':');
      if (
        separator > 0 &&
        safeEqual(decoded.slice(0, separator), credentials.user) &&
        safeEqual(decoded.slice(separator + 1), credentials.password)
      ) {
        return next();
      }
    }
    res.setHeader('WWW-Authenticate', 'Basic realm="api-docs"');
    res.status(401).send('Autenticación requerida');
  };
}
