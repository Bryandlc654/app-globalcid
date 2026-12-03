/**
 * Aún quedan muchos console.log de depuración en el código, algunos con datos
 * de usuarios. En producción se silencian log/info/debug/dir/table para que
 * no lleguen a los logs; warn y error se mantienen. El Logger de Nest no usa
 * console.log, así que no se ve afectado.
 *
 * LOG_LEVEL=debug los vuelve a activar (solo para diagnosticar).
 */
export function applyConsolePolicy(env: NodeJS.ProcessEnv, target: Console = console): boolean {
  const production = env.NODE_ENV === 'production';
  const debug = env.LOG_LEVEL?.trim().toLowerCase() === 'debug';
  if (!production || debug) return false;

  const noop = () => undefined;
  target.log = noop;
  target.info = noop;
  target.debug = noop;
  target.dir = noop;
  target.table = noop;
  return true;
}
