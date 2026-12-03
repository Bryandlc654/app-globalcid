/**
 * Valor de Express "trust proxy" a partir de TRUST_PROXY.
 *
 * Por defecto confía solo en proxies de red local o privada (loopback,
 * link-local y rangos privados): cubre Cloudflare Tunnel, Nginx o Docker en el
 * mismo host o red, y un cliente público no puede falsificar su IP con
 * X-Forwarded-For.
 *
 * TRUST_PROXY=false lo desactiva; un número indica cuántos saltos confiar; otro
 * texto se pasa tal cual a Express (p. ej. "10.0.0.0/8").
 */
export function resolveTrustProxy(raw: string | undefined): boolean | number | string {
  const value = raw?.trim();
  if (!value) return 'loopback, linklocal, uniquelocal';
  if (value === 'false') return false;
  if (value === 'true') return true;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}
