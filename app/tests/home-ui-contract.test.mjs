import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const HOME_TABS = [
  "features/home/components/tabs/QuickReservations.tsx",
  "features/home/components/tabs/ScheduledTrips.tsx",
];

test("el cierre de sesión usa el flujo real y no un placeholder", () => {
  // El header del Home ya no tiene menú: el cierre de sesión vive en Mi perfil.
  const header = read("features/home/components/header/HeaderSubContent.tsx");
  const account = read("features/profile/components/account/account.tsx");

  assert.doesNotMatch(header, /console\.log\("Cerrar sesión"\)/);
  assert.match(account, /useLogout\(\)/);
  assert.match(account, /postLogout\(\)/);
});

test("las listas del Home usan identificadores estables", () => {
  for (const path of HOME_TABS) {
    const source = read(path);
    assert.match(source, /key=\{item\.id\}/);
    assert.doesNotMatch(source, /index\.toString\(\)/);
    assert.doesNotMatch(source, /key=\{index\}/);
  }
});

test("las pestañas distinguen carga y error de un resultado vacío", () => {
  for (const path of HOME_TABS) {
    const source = read(path);
    assert.match(source, /isLoading\s*\?/);
    assert.match(source, /error\s*\?/);
    // Ante un error se ofrece reintentar en lugar de mostrar "sin resultados".
    assert.match(source, /Reintentar/);
    assert.match(source, /refetch\(\)/);
  }
});
