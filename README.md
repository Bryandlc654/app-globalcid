# GLOBALCID — Monorepo

Plataforma de reservas de viajes (autos y buses) compuesta por cuatro aplicaciones en un monorepo PNPM.

```text
globalcid/
├── apps/
│   ├── backend/       API NestJS + Prisma (PostgreSQL) + MinIO/S3
│   ├── panel-admin/   Panel de la plataforma (React + Vite)
│   └── panel-bus/     Panel de empresas de buses (React + Vite)
├── app/               App móvil pasajero/conductor (Expo / React Native)
├── docker/            Dockerfiles e nginx para desplegar backend y paneles
├── docker-compose.yml Postgres + MinIO (+ backend y paneles con el perfil "app")
└── .github/workflows/ CI
```

## Requisitos

- Node.js >= 22.12 y PNPM 10.33.0 (`corepack enable` lo instala según `packageManager`).
- Docker (para Postgres y MinIO en local).
- Para la app móvil: Android Studio / dispositivo Android y una cuenta de [EAS](https://expo.dev).

## Variables de entorno

Cada proyecto tiene su `.env.example`. Cópialo a `.env` en la misma carpeta y complétalo. **Nunca subas los `.env` reales.**

| Archivo | Para qué |
|---|---|
| `.env.example` (raíz) | `docker-compose.yml`: contraseñas de Postgres y MinIO, puertos, URL pública de la API y Firebase web para el build de los paneles |
| `apps/backend/.env.example` | API: base de datos, JWT, CORS, S3, SMTP, Firebase Admin, Mercado Pago, facturación, seed |
| `apps/panel-admin/.env.example` | URL de la API y Firebase web |
| `apps/panel-bus/.env.example` | URL de la API y Firebase web |
| `app/.env.example` | URL de la API, Google Sign-In y Firebase (respaldo) |

Puntos importantes:

- `CORS_ORIGINS` (backend) es **obligatorio en producción**: lista de orígenes de los paneles separados por comas. Se usa para CORS, CSRF y WebSockets.
- `JWT_SECRET` y `CSRF_SECRET` deben tener al menos 32 caracteres; `MASTER_KEY` son 32 bytes en hexadecimal.
- `MP_ENCRYPTION_KEY` es **obligatoria en producción** (la API no arranca sin ella ni con el antiguo valor por defecto `supersecret`).
- Las credenciales de terceros (Google, Firebase Admin, Mercado Pago) **no** hacen falta para arrancar: sin ellas solo falla, con un mensaje claro, la función que las usa. Útil para desarrollo y pruebas.
- La app Android necesita `app/android/app/google-services.json` (se descarga de la consola de Firebase; no se versiona).

## Puesta en marcha local

```bash
corepack enable
pnpm install                      # desde la raíz

cp .env.example .env              # y cambia las contraseñas
cp apps/backend/.env.example apps/backend/.env
cp apps/panel-admin/.env.example apps/panel-admin/.env
cp apps/panel-bus/.env.example apps/panel-bus/.env

pnpm docker:infra                 # Postgres + MinIO + creación de buckets
pnpm prisma:generate
pnpm prisma:migrate               # aplica las migraciones
pnpm seed                         # roles, permisos y usuario master (ver abajo)
pnpm dev                          # backend :3000, panel admin :5173, panel bus :5174
```

En Windows, `iniciar-dev.ps1` hace `pnpm dev` y además levanta el túnel de Cloudflare (`api.`, `admin.`, `bus.vynacode.dev`).

### Seed inicial

`pnpm seed` (idempotente) crea:

1. Los roles Staff protegidos **Administrador** (master) y **Suspendido**.
2. El catálogo RBAC del panel admin, asignado completo a Administrador.
3. El usuario master del panel admin si defines `SEED_MASTER_EMAIL` y `SEED_MASTER_PASSWORD` (mínimo 12 caracteres) en `apps/backend/.env`.

No carga datos de negocio (rutas, tarifas, planes, paquetes ni credenciales de pasarelas): se configuran desde el panel admin. Configura el SMTP: el panel admin usa el correo para verificación de inicio de sesión y recuperación de contraseña.

### Clave de cifrado de Mercado Pago

Las credenciales de las cuentas de Mercado Pago conectadas (empresas y conductores) se guardan cifradas con `MP_ENCRYPTION_KEY`. Si la cambias, o si el servidor funcionaba sin ella (los datos quedaron cifrados con `supersecret`), vuelve a cifrar los datos **después de un respaldo**:

```bash
cd apps/backend
MP_ENCRYPTION_KEY_OLD=supersecret MP_ENCRYPTION_KEY=<clave-nueva> pnpm run mp:reencrypt             # simulación
MP_ENCRYPTION_KEY_OLD=supersecret MP_ENCRYPTION_KEY=<clave-nueva> pnpm run mp:reencrypt -- --apply  # aplica
```

Es idempotente y transaccional. Los valores que no se pueden descifrar con ninguna de las dos claves se informan y no se tocan: esas cuentas deberán volver a conectarse.

## Comandos desde la raíz

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Backend y los dos paneles en paralelo |
| `pnpm build` | Build de backend y paneles |
| `pnpm start:prod` | Inicia el backend compilado |
| `pnpm typecheck` | TypeScript de backend y app móvil |
| `pnpm test:backend` / `test:admin` / `test:bus` / `test:app` | Pruebas de cada proyecto |
| `pnpm test:integration` | Pruebas de integración de autenticación (requiere Postgres) |
| `pnpm prisma:generate` / `prisma:migrate` | Cliente Prisma y migraciones |
| `pnpm seed` | Seed inicial |
| `pnpm docker:infra` | Solo Postgres + MinIO |
| `pnpm docker:up` | Stack completo en Docker (backend y paneles incluidos) |

## Docker

```bash
docker compose up -d                          # infraestructura
docker compose --profile app up -d --build    # + backend (:3000), panel admin (:5173), panel bus (:5174)
```

- El backend aplica `prisma migrate deploy` al arrancar y lee sus variables de `apps/backend/.env` (las obligatorias están marcadas en `apps/backend/.env.example`; sin ellas la API no arranca).
- MinIO usa la imagen `chainguard/minio`, porque MinIO dejó de publicar imágenes públicas en 2025. Para producción conviene fijar el digest o usar un S3 gestionado.
- Los paneles se compilan con las variables `PUBLIC_API_URL` y `FIREBASE_*` del `.env` de la raíz y se sirven con nginx.
- Para restaurar un respaldo: `docker compose exec -T postgres psql -U postgres -d globalcid < respaldo.sql` (los respaldos no se versionan).

## Despliegue

Cada aplicación se despliega por separado, idealmente en subdominios distintos (aísla cookies, almacenamiento y el impacto de un XSS):

- **Backend:** imagen `docker/backend.Dockerfile` (o `pnpm build:backend` + `pnpm start:prod`) detrás de un proxy HTTPS. Requiere PostgreSQL y un almacenamiento S3/MinIO.
- **Paneles:** imagen `docker/panel.Dockerfile` con `--build-arg APP_DIR=apps/panel-admin|apps/panel-bus`, o la carpeta `dist/` de `pnpm build:admin` / `build:bus` en cualquier hosting estático con *fallback* a `index.html`.
- Recuerda poner los dominios de los paneles en `CORS_ORIGINS`.

## App móvil (`app/`)

Expo SDK 57 + Expo Router, con carpeta nativa `android/` versionada.

```bash
cp app/.env.example app/.env       # EXPO_PUBLIC_API_URL_DEVELOP, EXPO_PUBLIC_CLIENT_ID, Firebase
# coloca google-services.json en app/android/app/
pnpm --dir app start               # servidor Metro
pnpm --dir app android             # compila e instala en un dispositivo/emulador
pnpm --dir app run typecheck
pnpm --dir app run test
```

Builds con EAS (`app/eas.json`):

```bash
npm i -g eas-cli && eas login
cd app
eas build --profile preview --platform android      # APK interno
eas build --profile production --platform android   # AAB para Play Store
```

- Las variables `EXPO_PUBLIC_*` se incrustan en el build: configúralas también como variables del proyecto en EAS (`eas env:create`) para cada perfil.
- El `projectId` y el `owner` de EAS están en `app/app.config.js`; si el proyecto cambia de cuenta, actualízalos.

## CI

`.github/workflows/ci.yml` ejecuta en cada push y PR: instalación, typecheck, lint (informativo por ahora), pruebas y build del backend, los dos paneles y la app móvil; además valida `docker-compose.yml` y construye la imagen del backend.
