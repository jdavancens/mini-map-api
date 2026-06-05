# mini-map-api

## Architecture

```
CLI (Python) ──▶ MinIO / Postgres / Redis
                      │
Browser/curl ──▶ nginx ──▶ API (TypeScript) ──▶ MinIO + Postgres
                      │
                 Worker (BullMQ + tippecanoe)
```

## Stack

### Languages & runtimes

| Layer | Language | Runtime |
|-------|----------|---------|
| Read API | TypeScript (ESM) | Node.js 20+ |
| Publish worker | TypeScript (ESM) | Node.js 20+ |
| CLI | Python 3.11+ | CPython (Docker image) |
| Shared types | TypeScript | compiled to ESM via `tsc` |

### Monorepo

- **npm workspaces** — `apps/api`, `apps/worker`, `packages/shared`
- **Python CLI** — standalone package in `apps/cli` (`pyproject.toml`, not an npm workspace)
- **Build** — `tsc` per TypeScript package; `tsx` for local dev watch mode
- **Orchestration** — Docker Compose (single `mini-map-api` bridge network)

### Application services

| Service | Role | Key dependencies |
|---------|------|------------------|
| `apps/api` | Read API (`/v4/{tileset}/{z}/{x}/{y}.mvt`) | [Fastify](https://fastify.dev/) 5, `pg` |
| `apps/worker` | Async publish job consumer | [BullMQ](https://docs.bullmq.io/) 5, `pg`, [tippecanoe](https://github.com/felt/tippecanoe) |
| `apps/cli` | Upload, publish, status commands (`minimap-api`) | [Typer](https://typer.tiangolo.com/), [boto3](https://boto3.amazonaws.com/), [psycopg](https://www.psycopg.org/) 3 |
| `packages/shared` | Shared TypeScript types and helpers | TypeScript only |

The CLI enqueues BullMQ jobs via a small Node script (`apps/cli/scripts/enqueue.mjs`) so Python does not need a Redis client.

### Infrastructure (Docker Compose)

| Service | Image | Purpose |
|---------|-------|---------|
| `postgres` | `postgres:16-alpine` | Tileset registry, access tokens, publish job state |
| `migrate` | `postgres:16-alpine` | One-shot schema init from `infra/postgres/init.sql` |
| `redis` | `redis:7-alpine` | BullMQ job queue backend |
| `minio` | `minio/minio:latest` | S3-compatible object storage (sources, recipes, tiles) |
| `minio-init` | `minio/mc:latest` | Creates the `mini-map-api` bucket on startup |
| `nginx` | `nginx:alpine` | Reverse proxy + tile cache stub (tuned in M4) |

### Data stores

**Postgres** (`infra/postgres/init.sql`):

- `tokens` — API access tokens and scopes
- `tilesets` — registry (`current_version`, zoom extents, bounds)
- `publish_jobs` — async publish lifecycle (`queued` → `running` → `succeeded` / `failed`)

No ORM; services use raw SQL via `pg` (Node) and `psycopg` (Python).

**MinIO** (S3-compatible key layout):

```
sources/{tileset_id}/v{version}/source.ldgeojson
recipes/{tileset_id}/v{version}/recipe.json
tilesets/{tileset_id}/v{version}/tiles.mbtiles
tilesets/{tileset_id}/v{version}/tiles/{z}/{x}/{y}.mvt   # M2+
```

**Redis** — single queue (`publish-tileset` by default) for BullMQ publish jobs.

### Request paths

| Path | Flow |
|------|------|
| **Write** | `minimap-api upload` → MinIO · `minimap-api publish` → Postgres job row + BullMQ enqueue → worker (tippecanoe in M1) |
| **Read** | Client → nginx (`:8080`) or API direct (`:3000`) → token check → tileset lookup → MVT bytes (M2) |

### Tooling & validation

- `scripts/validate-scaffold.sh` — structure checks without Docker
- `scripts/smoke.sh` — health and wiring smoke test against running stack
- [OpenSpec](openspec/) — change proposals and milestone specs (`openspec/changes/`)

### Ports (local)

| Port | Service |
|------|---------|
| 3000 | API (direct) |
| 8080 | nginx → API |
| 9001 | MinIO console |

## Quickstart

```bash
cp .env.example .env
docker compose up --build
```

Validate structure without Docker: `./scripts/validate-scaffold.sh`

In another terminal:

```bash
./scripts/smoke.sh
docker compose run --rm cli upload /data/sample/parks.ldgeojson --tileset demo.parks
docker compose run --rm cli publish --tileset demo.parks --recipe /recipes/parks.json
docker compose run --rm cli status <job-id>
```

- API (direct): http://localhost:3000
- API (via nginx): http://localhost:8080
- MinIO console: http://localhost:9001 (minioadmin / minioadmin)

Dev access token: `pk.dev.minimapapi.token` (see `.env.example`)

## Milestone Roadmap

| Milestone | Deliverable | Concept |
|-----------|-------------|---------|
| **Scaffold** | Dockerized monorepo, stub endpoints | Wiring |
| **M1** | tippecanoe: LD-GeoJSON → MBTiles → MinIO | Simplification, zoom extents |
| **M2** | API serves MVT from MBTiles | Vector Tiles API contract |
| **M3** | Publish flips `current_version` | MTS publish job semantics |
| **M4** | nginx cache + k6 load test | CDN TTL, spike behavior |

## Project Layout

```
apps/api/       TypeScript read API (Fastify)
apps/worker/    BullMQ publish job consumer
apps/cli/       Python upload/publish/status CLI (`minimap-api`)
packages/shared Shared types and helpers
infra/          Postgres schema, MinIO init, nginx config
data/sample/    Sample LD-GeoJSON
recipes/        Example MTS-style recipe
```

## Tile URL

```
GET /v4/{tileset}/{z}/{x}/{y}.mvt?access_token=pk.dev.minimapapi.token
```

Scaffold phase returns `501 Not Implemented` for registered tilesets (MVT serving lands in M2).
