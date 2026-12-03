import { Decimal } from '@prisma/client/runtime/client';

// Simula una tabla Payment/Credit en memoria con la semántica de updateMany.
const db = {
  payment: { id: 'pay-1', userId: 'user-1', credits: 10, status: 'pending', mpPaymentId: null as string | null },
  credit: { userId: 'user-1', credits: 0 },
};
const tx = {
  payment: {
    findUnique: jest.fn(async ({ where }: any) => (where.id === db.payment.id ? { ...db.payment } : null)),
    updateMany: jest.fn(async ({ where, data }: any) => {
      if (where.id !== db.payment.id || db.payment.status === where.status.not) return { count: 0 };
      Object.assign(db.payment, data);
      return { count: 1 };
    }),
  },
  credit: {
    update: jest.fn(async ({ data }: any) => {
      db.credit.credits += data.credits.increment;
      return db.credit;
    }),
  },
};
jest.mock('src/lib/prisma', () => ({
  prisma: {
    $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
    payment: {
      updateMany: (args: any) => tx.payment.updateMany(args),
    },
  },
}));

import { PrismaPaymentsRepository } from './payments.repository';

describe('PrismaPaymentsRepository: webhook de créditos', () => {
  const repo = new PrismaPaymentsRepository();

  beforeEach(() => {
    db.payment.status = 'pending';
    db.payment.mpPaymentId = null;
    db.credit.credits = 0;
  });

  it('acredita una sola vez aunque Mercado Pago reintente el webhook', async () => {
    const first = await repo.approveAndCredit('pay-1', 'mp-1', new Decimal(20));
    const retry = await repo.approveAndCredit('pay-1', 'mp-1', new Decimal(20));

    expect(first).toEqual({ credited: true, credits: 10 });
    expect(retry).toEqual({ credited: false, reason: 'already_approved' });
    expect(db.credit.credits).toBe(10);
    expect(db.payment).toMatchObject({ status: 'approved', mpPaymentId: 'mp-1' });
  });

  it('un rechazo tardío no deshace la compra aprobada ni permite reacreditar', async () => {
    await repo.approveAndCredit('pay-1', 'mp-1', new Decimal(20));
    await repo.markRejectedUnlessApproved('pay-1');
    await repo.approveAndCredit('pay-1', 'mp-1', new Decimal(20));

    expect(db.payment.status).toBe('approved');
    expect(db.credit.credits).toBe(10);
  });

  it('ignora referencias inexistentes', async () => {
    await expect(repo.approveAndCredit('otro', 'mp-9', new Decimal(1))).resolves.toEqual({
      credited: false,
      reason: 'not_found',
    });
    expect(db.credit.credits).toBe(0);
  });
});
