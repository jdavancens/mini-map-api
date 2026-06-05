## Why

Interview prep for Mapbox SDE III (Maps API) requires hands-on fluency with the read path (vector tile serving, caching, auth) and write path (publish jobs, tileset registry). **mini-map-api** provides a toy but faithful slice of that architecture without claiming production Mapbox experience.

## What Changes

- Bootstrap a Dockerized monorepo with TypeScript read API, BullMQ worker, Python CLI, MinIO, Postgres, Redis, and nginx cache stub
- Wire stub endpoints and job handlers ready for incremental milestone implementation
- Add sample LD-GeoJSON data, example recipe, and smoke test script
- Document milestone roadmap (M1–M4) aligned with Mapbox Vector Tiles API concepts

## Capabilities

### New Capabilities

- `vector-tiles-api`: Read path — slippy tile URLs, token auth, Cache-Control headers, MVT serving (stub → M2)
- `tileset-publish`: Write path — upload sources, enqueue publish jobs, job status, tileset registry
- `cli`: Python CLI for upload, publish, and status commands

### Modified Capabilities

_(none — greenfield project)_

## Impact

- New repository structure: `apps/api`, `apps/worker`, `apps/cli`, `packages/shared`, `infra/`
- Docker Compose orchestrates all local dependencies
- No external AWS services; MinIO and local Postgres mirror S3/RDS patterns
