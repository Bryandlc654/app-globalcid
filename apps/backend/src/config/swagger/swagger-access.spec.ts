import { resolveSwaggerAccess, swaggerBasicAuth } from './swagger-access';
import { resolveTrustProxy } from '../app/trust-proxy';

describe('resolveSwaggerAccess', () => {
  it('activo en desarrollo y desactivable', () => {
    expect(resolveSwaggerAccess({ NODE_ENV: 'development' }).enabled).toBe(true);
    expect(resolveSwaggerAccess({ NODE_ENV: 'development', SWAGGER_ENABLED: 'false' }).enabled).toBe(false);
  });

  it('en producción solo con SWAGGER_ENABLED=true y credenciales', () => {
    expect(resolveSwaggerAccess({ NODE_ENV: 'production' }).enabled).toBe(false);
    expect(resolveSwaggerAccess({ NODE_ENV: 'production', SWAGGER_ENABLED: 'true' }).enabled).toBe(false);
    expect(
      resolveSwaggerAccess({
        NODE_ENV: 'production',
        SWAGGER_ENABLED: 'true',
        SWAGGER_USER: 'docs',
        SWAGGER_PASSWORD: 'secreto',
      }),
    ).toEqual({ enabled: true, basicAuth: { user: 'docs', password: 'secreto' } });
  });

  it('la auth básica rechaza credenciales incorrectas', () => {
    const mw = swaggerBasicAuth({ user: 'docs', password: 'secreto' });
    const run = (authorization?: string) => {
      const res: any = { setHeader: jest.fn(), status: jest.fn(() => res), send: jest.fn() };
      const next = jest.fn();
      mw({ headers: { authorization } } as any, res, next);
      return { next, res };
    };
    const basic = (v: string) => `Basic ${Buffer.from(v).toString('base64')}`;
    expect(run(basic('docs:secreto')).next).toHaveBeenCalled();
    expect(run(basic('docs:otra')).res.status).toHaveBeenCalledWith(401);
    expect(run().res.status).toHaveBeenCalledWith(401);
  });
});

describe('resolveTrustProxy', () => {
  it('por defecto confía solo en redes locales/privadas', () => {
    expect(resolveTrustProxy(undefined)).toBe('loopback, linklocal, uniquelocal');
    expect(resolveTrustProxy('false')).toBe(false);
    expect(resolveTrustProxy('2')).toBe(2);
    expect(resolveTrustProxy('10.0.0.0/8')).toBe('10.0.0.0/8');
  });
});
