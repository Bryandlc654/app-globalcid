import { parseMpNotification } from './mp-webhook.notification';

describe('parseMpNotification', () => {
  it('normaliza una notificación válida (id numérico o texto)', () => {
    expect(parseMpNotification({ type: 'payment', action: 'payment.created', data: { id: 123 }, extra: 1 })).toEqual({
      type: 'payment',
      action: 'payment.created',
      data: { id: '123' },
    });
    expect(parseMpNotification({ type: 'subscription_preapproval', data: { id: 'abc-1' } })?.data.id).toBe('abc-1');
  });

  it('descarta cuerpos sin type o data.id válidos', () => {
    for (const body of [null, 'x', {}, { type: 'payment' }, { data: { id: 1 } }, { type: 'payment', data: { id: '../x' } }, { type: 'PAY MENT', data: { id: 1 } }]) {
      expect(parseMpNotification(body)).toBeNull();
    }
  });
});
