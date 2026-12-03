import { setupStaticAssets } from './static.config';

const prefixes = (useStaticAssets: jest.Mock) =>
  useStaticAssets.mock.calls.map(([, options]) => options?.prefix).filter(Boolean);

describe('setupStaticAssets', () => {
  it('no publica los uploads heredados por defecto (documentos de identidad)', () => {
    const useStaticAssets = jest.fn();
    setupStaticAssets({ useStaticAssets } as any, {});
    expect(prefixes(useStaticAssets)).toEqual([]);
  });

  it('con LEGACY_UPLOADS_ENABLED=true los sirve y permite embeberlos cross-origin', () => {
    const useStaticAssets = jest.fn();
    const setHeader = jest.fn();
    setupStaticAssets({ useStaticAssets } as any, { LEGACY_UPLOADS_ENABLED: 'true' });

    expect(prefixes(useStaticAssets)).toEqual(['/uploads/local', '/uploads/Files']);
    const files = useStaticAssets.mock.calls.find(([, o]) => o?.prefix === '/uploads/Files');
    files[1].setHeaders({ setHeader });
    expect(setHeader).toHaveBeenCalledWith('Cross-Origin-Resource-Policy', 'cross-origin');
  });
});
