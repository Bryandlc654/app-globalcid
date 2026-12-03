// Arranca el backend compilado.
// `nest build` deja la salida en dist/src/main.js (porque el proyecto compila
// también generated/ y prisma/), y el código importa con rutas absolutas
// "src/..." y "generated/...": se resuelven contra dist/ mediante NODE_PATH.
const fs = require('fs');
const path = require('path');
const Module = require('module');

const distDir = path.join(__dirname, 'dist');
process.env.NODE_PATH = [distDir, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();

const candidates = [path.join(distDir, 'src', 'main.js'), path.join(distDir, 'main.js')];
const entry = candidates.find((file) => fs.existsSync(file));
if (!entry) {
  console.error('No se encontró dist/src/main.js ni dist/main.js: ejecuta "pnpm run build" primero.');
  process.exit(1);
}
require(entry);
