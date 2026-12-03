const findFirst = jest.fn();
jest.mock('src/lib/prisma', () => ({ prisma: { companyUser: { findFirst } } }));

import { BadRequestException } from '@nestjs/common';
import { PrismaFacturadorprovisorRepository } from './facturadorprovisor.repository';

describe('myApi: facturador de la empresa del usuario', () => {
  const repo = new (PrismaFacturadorprovisorRepository as any)();

  beforeEach(() => {
    findFirst.mockReset();
    findFirst.mockResolvedValue({ company: { domain: 'https://fac.empresa.pe', key_facturador: 'k' } });
  });

  it.each([['id como string', 'user-1'], ['usuario como objeto', { id: 'user-1' }]])(
    'filtra por el usuario (%s)',
    async (_caso, account) => {
      await expect(repo.myApi(account)).resolves.toEqual({
        baseurl: 'https://fac.empresa.pe/api/external/',
        apiKey: 'k',
      });
      expect(findFirst.mock.calls[0][0].where.id).toBe('user-1');
    },
  );

  it('sin usuario no consulta (antes devolvía el facturador de otra empresa)', async () => {
    await expect(repo.myApi(undefined)).rejects.toBeInstanceOf(BadRequestException);
    await expect(repo.myApi({})).rejects.toBeInstanceOf(BadRequestException);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('falla claro si la empresa no tiene facturador interno', async () => {
    findFirst.mockResolvedValue(null);
    await expect(repo.myApi('user-1')).rejects.toThrow(/facturador interno/);
  });
});
