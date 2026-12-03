# syntax=docker/dockerfile:1
# Paneles web (Vite) servidos como estáticos con nginx. Contexto: raíz del monorepo.
#   docker build -f docker/panel.Dockerfile --build-arg APP_DIR=apps/panel-admin -t globalcid-admin .
# Las variables VITE_* se incrustan en el build: pásalas como build args.

FROM node:22-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /repo
ARG APP_DIR
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY app/package.json app/
COPY apps/backend/package.json apps/backend/
COPY apps/panel-admin/package.json apps/panel-admin/
COPY apps/panel-bus/package.json apps/panel-bus/
RUN pnpm install --frozen-lockfile --filter ./${APP_DIR}
COPY ${APP_DIR} ${APP_DIR}

ARG VITE_API_URL_DEVELOP
ARG VITE_API_URL_PRODUCTION
ARG VITE_API_KEY
ARG VITE_AUTH_DOMAIN
ARG VITE_PROJECT_ID
ARG VITE_STORAGE_BUCKET
ARG VITE_MESSAGING_SENDER_ID
ARG VITE_APP_ID
ARG VITE_DATABASE_URL
ARG VITE_MEASUREMENT_ID
ENV VITE_API_URL_DEVELOP=$VITE_API_URL_DEVELOP \
    VITE_API_URL_PRODUCTION=$VITE_API_URL_PRODUCTION \
    VITE_API_KEY=$VITE_API_KEY \
    VITE_AUTH_DOMAIN=$VITE_AUTH_DOMAIN \
    VITE_PROJECT_ID=$VITE_PROJECT_ID \
    VITE_STORAGE_BUCKET=$VITE_STORAGE_BUCKET \
    VITE_MESSAGING_SENDER_ID=$VITE_MESSAGING_SENDER_ID \
    VITE_APP_ID=$VITE_APP_ID \
    VITE_DATABASE_URL=$VITE_DATABASE_URL \
    VITE_MEASUREMENT_ID=$VITE_MEASUREMENT_ID
RUN pnpm --dir ${APP_DIR} run build

FROM nginx:1.29-alpine AS runtime
ARG APP_DIR
COPY docker/nginx-spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/${APP_DIR}/dist /usr/share/nginx/html
EXPOSE 80
