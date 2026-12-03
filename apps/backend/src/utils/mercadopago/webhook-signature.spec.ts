import { createHmac } from 'crypto';
import { mpWebhookSecrets, verifyMpWebhookSignature } from './webhook-signature';

const SECRET = 'clave-webhook';
const NOW = 1_764_000_000_000;
const sign = (manifest: string, secret = SECRET) =>
  createHmac('sha256', secret).update(manifest).digest('hex');

describe('verifyMpWebhookSignature', () => {
  const ts = String(NOW);
  const v1 = sign(`id:123456;request-id:req-1;ts:${ts};`);

  it('acepta una firma válida', () => {
    expect(
      verifyMpWebhookSignature(
        { signature: `ts=${ts},v1=${v1}`, requestId: 'req-1', dataId: 123456 },
        [SECRET],
        NOW,
      ),
    ).toEqual({ ok: true });
  });

  it('acepta si coincide cualquiera de las claves configuradas', () => {
    expect(
      verifyMpWebhookSignature(
        { signature: `ts=${ts},v1=${v1}`, requestId: 'req-1', dataId: '123456' },
        mpWebhookSecrets(`otra, ${SECRET}`),
        NOW,
      ).ok,
    ).toBe(true);
  });

  it('pone en minúsculas el data.id alfanumérico', () => {
    const sig = sign(`id:abc123;ts:${ts};`);
    expect(
      verifyMpWebhookSignature({ signature: `ts=${ts},v1=${sig}`, dataId: 'ABC123' }, [SECRET], NOW)
        .ok,
    ).toBe(true);
  });

  it('rechaza firma ausente, malformada, alterada o con otra clave', () => {
    const base = { requestId: 'req-1', dataId: 123456 };
    expect(verifyMpWebhookSignature(base, [SECRET], NOW)).toEqual({
      ok: false,
      reason: 'missing_signature',
    });
    expect(verifyMpWebhookSignature({ ...base, signature: 'v1=abc' }, [SECRET], NOW)).toEqual({
      ok: false,
      reason: 'malformed',
    });
    expect(
      verifyMpWebhookSignature({ ...base, dataId: 999, signature: `ts=${ts},v1=${v1}` }, [SECRET], NOW),
    ).toEqual({ ok: false, reason: 'mismatch' });
    expect(
      verifyMpWebhookSignature({ ...base, signature: `ts=${ts},v1=${v1}` }, ['otra-clave'], NOW),
    ).toEqual({ ok: false, reason: 'mismatch' });
  });

  it('rechaza notificaciones antiguas (reenvío)', () => {
    expect(
      verifyMpWebhookSignature(
        { signature: `ts=${ts},v1=${v1}`, requestId: 'req-1', dataId: 123456 },
        [SECRET],
        NOW + 60 * 60 * 1000,
      ),
    ).toEqual({ ok: false, reason: 'expired' });
  });
});
