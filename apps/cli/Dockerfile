FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app/apps/cli

COPY apps/cli/package.json ./
RUN npm install

COPY apps/cli/pyproject.toml ./
COPY apps/cli/minimap_api ./minimap_api
COPY apps/cli/scripts ./scripts

RUN pip3 install --no-cache-dir --break-system-packages .

ENV ENQUEUE_SCRIPT=/app/apps/cli/scripts/enqueue.mjs

ENTRYPOINT ["minimap-api"]
