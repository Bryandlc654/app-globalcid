# syntax=docker/dockerfile:1
# Backend NestJS + Prisma. Contexto de build: raíz del monorepo.
#   docker build -f docker/backend.Dockerfile -t globalcid-backend .

FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /repo

# ---------- dependencias ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# Se copian los package.json de todo el workspace para que el lockfile coincida,
# pero solo se instala el backend.
COPY app/package.json app/
COPY apps/backend/package.json apps/backend/
COPY apps/panel-admin/package.json apps/panel-admin/
COPY apps/panel-bus/package.json apps/panel-bus/
RUN pnpm install --frozen-lockfile --filter ./apps/backend

# ---------- build ----------
FROM deps AS build
COPY apps/backend apps/backend
WORKDIR /repo/apps/backend
# prisma.config.ts exige DATABASE_URL incluso para generar el cliente (no se conecta).
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" pnpm exec prisma generate \
    && pnpm run build

# ---------- runtime ----------
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /repo /repo
WORKDIR /repo/apps/backend
EXPOSE 3000
# Aplica migraciones pendientes y arranca la API.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node start-prod.js"]
