/**
 * Notificación de webhook de Mercado Pago (formato "webhooks", no IPN).
 *
 * Es una interfaz a propósito: el ValidationPipe global tiene
 * forbidNonWhitelisted y una clase DTO rechazaría los muchos campos que
 * Mercado Pago envía y que no controlamos. La validación la hace
 * parseMpNotification, que solo deja pasar lo que los handlers usan.
 */
export interface MpWebhookBody {
  type?: unknown;
  action?: unknown;
  data?: { id?: unknown } | null;
  [key: string]: unknown;
}

export interface MpWebhookNotification {
  type: string;
  action?: string;
  data: { id: string };
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const TYPE_PATTERN = /^[a-z_]{1,64}$/;

/** Devuelve la notificación normalizada o null si no tiene type y data.id válidos. */
export function parseMpNotification(body: unknown): MpWebhookNotification | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as MpWebhookBody;
  const type = typeof raw.type === 'string' ? raw.type : undefined;
  const rawId = raw.data?.id;
  const id = typeof rawId === 'number' ? String(rawId) : typeof rawId === 'string' ? rawId : undefined;
  if (!type || !TYPE_PATTERN.test(type) || !id || !ID_PATTERN.test(id)) return null;
  return {
    type,
    action: typeof raw.action === 'string' ? raw.action.slice(0, 64) : undefined,
    data: { id },
  };
}
