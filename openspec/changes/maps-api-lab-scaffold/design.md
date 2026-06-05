## Context

mini-map-api mirrors Mapbox's write + read path at lab scale. Public Mapbox docs define the Vector Tiles API contract (`/v4/{tileset}/{z}/{x}/{y}.mvt`), cache TTLs (`max-age=43200`, `s-maxage=300`), and MTS-style publish jobs. This design scaffolds those concepts locally.

## Goals / Non-Goals

**Goals:**
- Docker Compose runs all services with one command
- Real wiring: CLI uploads to MinIO, enqueues BullMQ jobs, reads Postgres; API validates tokens and checks tileset registry
- Stub business logic (no tippecanoe execution, no MVT bytes yet) with clear milestone path

**Non-Goals:**
- Production auth, rate limiting, WAF, multi-region
- AWS CDK / ECS / Step Functions (local only)
- Real CDN cache hits (nginx pass-through stub for M4)

## Decisions

### Monorepo layout

npm workspaces for TypeScript (`apps/api`, `apps/worker`, `packages/shared`); Python CLI independent in `apps/cli`.

### Read API: Fastify + TypeScript

Lightweight, good for high-QPS demos. Routes match Mapbox URL shape.

### Job queue: BullMQ + Redis

Async publish job mental model matches MTS. Simpler local dev than Step Functions Local.

### Storage: MinIO

S3-compatible keys:

```
sources/{tileset_id}/v{version}/source.ldgeojson
recipes/{tileset_id}/v{version}/recipe.json
tilesets/{tileset_id}/v{version}/tiles.mbtiles
tilesets/{tileset_id}/v{version}/tiles/{z}/{x}/{y}.mvt  (M2+)
```

### Database: Postgres init SQL

Tables: `tokens`, `tilesets`, `publish_jobs`. No ORM in scaffold.

### Cache headers

Match Vector Tiles API defaults on tile responses:
- `Content-Type: application/vnd.mapbox-vector-tile`
- `Cache-Control: public, max-age=43200, s-maxage=300`

### tippecanoe in worker image

Installed in worker Dockerfile for M1; scaffold worker stub skips execution.

## Risks / Trade-offs

- **MBTiles vs extracted tiles** → M2 starts with on-the-fly MBTiles read; extract-to-S3 optional later
- **Apple Silicon** → worker image may need `platform: linux/amd64` for tippecanoe binary
- **MinIO init** → `minio/mc` sidecar creates bucket on startup

## Milestone Roadmap

| Milestone | Deliverable |
|-----------|-------------|
| M1 | tippecanoe: LD-GeoJSON → MBTiles → MinIO |
| M2 | API serves MVT from MBTiles |
| M3 | Publish flips `current_version` (blue/green) |
| M4 | nginx cache tuning + k6 load test |
