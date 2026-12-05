# syntax=docker/dockerfile:1
# Imagen para DESARROLLO del front (Vite con recarga en vivo).
# En producción no se usa: Cloudflare sirve los archivos de dist/.
FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV WRANGLER_SEND_METRICS=false

FROM base AS deps
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm npm ci

FROM deps AS dev
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]
