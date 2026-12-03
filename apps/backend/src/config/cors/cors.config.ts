import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

/**
 * Orígenes de desarrollo local, usados solo si CORS_ORIGINS no está definido
 * y NODE_ENV no es "production".
 */
const LOCAL_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

/**
 * Orígenes permitidos (paneles web), leídos de la variable de entorno
 * CORS_ORIGINS: lista separada por comas, por ejemplo
 *   CORS_ORIGINS=https://admin.vynacode.dev,https://bus.vynacode.dev
 *
 * Se lee en cada llamada (no al importar el módulo) porque ConfigModule carga
 * el archivo .env después de que se importan estos archivos.
 * En producción no hay valores por defecto: sin CORS_ORIGINS se rechaza todo
 * origen cruzado. Nunca se usa el comodín "*", porque las sesiones van en cookies.
 */
export function getAllowedOrigins(): string[] {
  const configured = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0 && origin !== '*');

  if (configured.length > 0) return configured;
  if (process.env.NODE_ENV === 'production') return [];
  return LOCAL_DEV_ORIGINS;
}

export function isOriginAllowed(origin: string | undefined): boolean {
  return !!origin && getAllowedOrigins().includes(origin);
}

export const corsConfig: CorsOptions = {
  // Las peticiones sin Origin (app móvil, curl, servidor a servidor) no usan CORS.
  origin: (origin, callback) => {
    callback(null, !origin || isOriginAllowed(origin));
  },
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  credentials: true,
};
