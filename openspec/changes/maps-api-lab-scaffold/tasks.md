## 1. Project scaffold

- [x] 1.1 Create OpenSpec change and artifacts
- [x] 1.2 Add root package.json, .env.example, .gitignore, README
- [x] 1.3 Add infra: Postgres init, MinIO bucket init, nginx config
- [x] 1.4 Create packages/shared types and helpers

## 2. Applications

- [x] 2.1 Scaffold apps/api (Fastify, auth, tile route stub, Dockerfile)
- [x] 2.2 Scaffold apps/worker (BullMQ stub, tippecanoe in image, Dockerfile)
- [x] 2.3 Scaffold apps/cli (Typer upload/publish/status, Dockerfile)

## 3. Integration

- [x] 3.1 Write docker-compose.yml with all services and healthchecks
- [x] 3.2 Add sample data, recipe, smoke script
- [x] 3.3 Verify docker compose up and smoke test

## 4. Milestones (post-scaffold)

- [ ] 4.1 M1: tippecanoe LD-GeoJSON → MBTiles → MinIO in worker
- [ ] 4.2 M2: API serves MVT from MBTiles
- [ ] 4.3 M3: Publish flips current_version (blue/green)
- [ ] 4.4 M4: nginx cache tuning + k6 load test
