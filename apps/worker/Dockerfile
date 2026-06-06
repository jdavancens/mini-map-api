FROM node:20-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/worker/package.json ./apps/worker/

RUN npm install --workspace=@mini-map-api/shared --workspace=@mini-map-api/worker 2>/dev/null || npm install

COPY packages/shared ./packages/shared
COPY apps/worker ./apps/worker

RUN npm run build -w @mini-map-api/shared && npm run build -w @mini-map-api/worker

FROM node:20-bookworm-slim

RUN echo 'deb http://deb.debian.org/debian bookworm-backports main' > /etc/apt/sources.list.d/backports.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends -t bookworm-backports \
    tippecanoe \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/worker/package.json ./apps/worker/

RUN npm install --omit=dev --workspace=@mini-map-api/shared --workspace=@mini-map-api/worker 2>/dev/null || npm install --omit=dev

COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist

WORKDIR /app/apps/worker

CMD ["node", "dist/index.js"]
