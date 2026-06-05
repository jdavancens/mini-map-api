FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN npm install --workspace=@mini-map-api/shared --workspace=@mini-map-api/api 2>/dev/null || npm install

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm run build -w @mini-map-api/shared && npm run build -w @mini-map-api/api

FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN npm install --omit=dev --workspace=@mini-map-api/shared --workspace=@mini-map-api/api 2>/dev/null || npm install --omit=dev

COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/api/dist ./apps/api/dist

WORKDIR /app/apps/api

EXPOSE 3000

CMD ["node", "dist/index.js"]
