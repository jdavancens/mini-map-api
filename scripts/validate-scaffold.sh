#!/usr/bin/env bash
# Validates scaffold structure when Docker is unavailable.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> TypeScript build"
npm run build

echo "==> Required files"
required=(
  docker-compose.yml
  apps/api/Dockerfile
  apps/worker/Dockerfile
  apps/cli/Dockerfile
  infra/postgres/init.sql
  infra/nginx/nginx.conf
  data/sample/parks.ldgeojson
  recipes/parks.json
  scripts/smoke.sh
)

for f in "${required[@]}"; do
  [ -f "$f" ] || { echo "Missing: $f"; exit 1; }
done

echo "==> OpenSpec change"
[ -f openspec/changes/maps-api-lab-scaffold/proposal.md ] || exit 1

echo ""
echo "Scaffold validation passed."
echo "Run: docker compose up --build && ./scripts/smoke.sh"
