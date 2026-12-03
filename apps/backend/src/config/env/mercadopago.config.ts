/**
 * Credenciales de Mercado Pago de la plataforma.
 *
 * Nunca deben escribirse en el código: se leen de variables de entorno en el
 * momento de usarlas, para que la app arranque aunque un módulo de pagos no
 * esté configurado y falle con un mensaje claro solo cuando se use.
 */
export const MP_ENV = {
  /** Access token de la cuenta marketplace de la plataforma (preferencias y consulta de pagos). */
  MARKETPLACE_ACCESS_TOKEN: 'MP_MARKETPLACE_ACCESS_TOKEN',
  /** Access token usado para consultar métricas de pagos recibidos en el panel admin. */
  METRICS_ACCESS_TOKEN: 'MP_METRICS_ACCESS_TOKEN',
  /** Access token de la cuenta que emite payouts a conductores. */
  PAYROLL_ACCESS_TOKEN: 'MP_PAYROLL_ACCESS_TOKEN',
  /** Client ID de la aplicación OAuth (conexión de cuentas de empresas). */
  OAUTH_CLIENT_ID: 'MP_OAUTH_CLIENT_ID',
  /** Client secret de la aplicación OAuth. */
  OAUTH_CLIENT_SECRET: 'MP_OAUTH_CLIENT_SECRET',
  /** Access token para suscripciones de empresas de buses y pagos de reservas a empresas. */
  SUBSCRIPTIONS_ACCESS_TOKEN: 'TOKEN_ACCESS_SUB',
} as const;

export type MercadoPagoEnvKey = (typeof MP_ENV)[keyof typeof MP_ENV];

export function readMercadoPagoEnv(name: MercadoPagoEnvKey): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function requireMercadoPagoEnv(name: MercadoPagoEnvKey): string {
  const value = readMercadoPagoEnv(name);
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}: configúrala con la credencial de Mercado Pago correspondiente.`,
    );
  }
  return value;
}
