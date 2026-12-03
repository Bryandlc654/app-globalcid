import { applyConsolePolicy } from './console-policy';

const fakeConsole = () =>
  ({ log: jest.fn(), info: jest.fn(), debug: jest.fn(), dir: jest.fn(), table: jest.fn(), warn: jest.fn(), error: jest.fn() }) as any;

describe('applyConsolePolicy', () => {
  it('en producción silencia log/info/debug y mantiene warn/error', () => {
    const c = fakeConsole();
    const warn = c.warn;
    expect(applyConsolePolicy({ NODE_ENV: 'production' }, c)).toBe(true);
    c.log('dato sensible');
    expect(c.warn).toBe(warn);
  });

  it('no toca nada fuera de producción o con LOG_LEVEL=debug', () => {
    expect(applyConsolePolicy({ NODE_ENV: 'development' }, fakeConsole())).toBe(false);
    expect(applyConsolePolicy({ NODE_ENV: 'production', LOG_LEVEL: 'debug' }, fakeConsole())).toBe(false);
  });
});
