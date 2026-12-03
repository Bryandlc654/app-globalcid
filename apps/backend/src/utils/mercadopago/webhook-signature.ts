import { createHmac, timingSafeEqual } from 'crypto';

/** Variable con la(s) clave(s) secreta(s) de webhooks de Mercado Pago. */
export const MP_WEBHOOK_SECRET_ENV = 'MP_WEBHOOK_SECRET';

/** Antigüedad máxima aceptada de una notificación (protege contra reenvíos). */
export const MP_WEBHOOK_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Claves configuradas. Admite varias separadas por coma porque las
 * suscripciones usan otra aplicación de Mercado Pago (TOKEN_ACCESS_SUB) y cada
 * aplicación tiene su propia clave secreta de webhooks.
 */
export function mpWebhookSecrets(raw = process.env[MP_WEBHOOK_SECRET_ENV]): string[] {
  return (raw ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

export interface MpSignatureInput {
  /** Cabecera x-signature: "ts=1704908010,v1=<hex>". */
  signature?: string;
  /** Cabecera x-request-id. */
  requestId?: string;
  /** data.id de la notificación (query ?data.id= o, si falta, body.data.id). */
  dataId?: string | number;
}

export type MpSignatureResult =
  | { ok: true }
  | { ok: false; reason: 'missing_signature' | 'malformed' | 'expired' | 'mismatch' };

function parseSignature(header: string): { ts?: string; v1?: string } {
  const parts: Record<string, string> = {};
  for (const part of header.split(',')) {
    const [key, ...rest] = part.split('=');
    if (key && rest.length) parts[key.trim()] = rest.join('=').trim();
  }
  return { ts: parts.ts, v1: parts.v1 };
}

/**
 * Verifica la firma HMAC-SHA256 que Mercado Pago envía en x-signature.
 * Plantilla firmada (documentación de MP): "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
 * omitiendo las partes que no lleguen. data.id alfanumérico va en minúsculas.
 */
export function verifyMpWebhookSignature(
  input: MpSignatureInput,
  secrets: string[],
  now = Date.now(),
): MpSignatureResult {
  if (!input.signature) return { ok: false, reason: 'missing_signature' };
  const { ts, v1 } = parseSignature(input.signature);
  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1) || !/^\d+$/.test(ts)) {
    return { ok: false, reason: 'malformed' };
  }

  // MP envía ts en milisegundos (algunas integraciones antiguas, en segundos).
  const tsMs = ts.length <= 10 ? Number(ts) * 1000 : Number(ts);
  if (Math.abs(now - tsMs) > MP_WEBHOOK_MAX_AGE_MS) return { ok: false, reason: 'expired' };

  let manifest = '';
  if (input.dataId !== undefined && input.dataId !== '') {
    const id = String(input.dataId);
    manifest += `id:${/^[a-z0-9]+$/i.test(id) ? id.toLowerCase() : id};`;
  }
  if (input.requestId) manifest += `request-id:${input.requestId};`;
  manifest += `ts:${ts};`;

  const received = Buffer.from(v1.toLowerCase(), 'hex');
  for (const secret of secrets) {
    const expected = createHmac('sha256', secret).update(manifest).digest();
    if (expected.length === received.length && timingSafeEqual(expected, received)) {
      return { ok: true };
    }
  }
  return { ok: false, reason: 'mismatch' };
}
