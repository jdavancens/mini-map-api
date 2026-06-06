#!/usr/bin/env bash
set -euo pipefail

API_URL="${API_URL:-http://localhost:8080}"
TOKEN="${DEV_ACCESS_TOKEN:-pk.dev.minimapapi.token}"

echo "==> Health check"
curl -sf "${API_URL}/health" | grep -q '"status":"ok"'
echo "OK"

echo "==> Tile route (unpublished tileset expects 404)"
STATUS=$(curl -s -o /tmp/tile-response.json -w "%{http_code}" \
  "${API_URL}/v4/demo.parks/10/163/395.mvt?access_token=${TOKEN}")

if [ "$STATUS" != "404" ]; then
  echo "Expected 404 for unpublished or empty tile, got ${STATUS}"
  cat /tmp/tile-response.json
  exit 1
fi
echo "OK (404 — publish demo.parks to get MVT bytes)"

echo "==> Missing token (expect 401)"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
  "${API_URL}/v4/demo.parks/10/163/395.mvt")
if [ "$STATUS" != "401" ]; then
  echo "Expected 401, got ${STATUS}"
  exit 1
fi
echo "OK"

echo "==> Unknown tileset (expect 404)"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
  "${API_URL}/v4/unknown.tileset/10/163/395.mvt?access_token=${TOKEN}")
if [ "$STATUS" != "404" ]; then
  echo "Expected 404, got ${STATUS}"
  exit 1
fi
echo "OK"

echo "==> nginx cache header"
CACHE_HDR=$(curl -s -D - -o /dev/null \
  "${API_URL}/v4/demo.parks/10/163/395.mvt?access_token=${TOKEN}" | grep -i 'x-cache-status' || true)
if [ -z "$CACHE_HDR" ]; then
  echo "Expected X-Cache-Status header from nginx"
  exit 1
fi
echo "OK ($CACHE_HDR)"

echo ""
echo "All smoke checks passed."
