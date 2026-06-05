-- mini-map-api schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS tokens (
  token TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  scopes TEXT[] NOT NULL DEFAULT '{tilesets:read}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tilesets (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  current_version INTEGER NOT NULL DEFAULT 0,
  minzoom INTEGER NOT NULL DEFAULT 0,
  maxzoom INTEGER NOT NULL DEFAULT 14,
  bounds DOUBLE PRECISION[4],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$ BEGIN
  CREATE TYPE publish_job_status AS ENUM ('queued', 'running', 'succeeded', 'failed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS publish_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tileset_id TEXT NOT NULL REFERENCES tilesets(id),
  version INTEGER NOT NULL,
  source_s3_key TEXT NOT NULL,
  recipe_s3_key TEXT NOT NULL,
  status publish_job_status NOT NULL DEFAULT 'queued',
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_publish_jobs_tileset ON publish_jobs(tileset_id);
CREATE INDEX IF NOT EXISTS idx_publish_jobs_status ON publish_jobs(status);

-- Seed dev token
INSERT INTO tokens (token, owner, scopes)
VALUES ('pk.dev.minimapapi.token', 'dev', '{tilesets:read}')
ON CONFLICT (token) DO NOTHING;

-- Seed demo tileset (no published version yet)
INSERT INTO tilesets (id, owner, current_version, minzoom, maxzoom, bounds)
VALUES ('demo.parks', 'dev', 0, 0, 14, ARRAY[-122.52, 37.74, -122.35, 37.82])
ON CONFLICT (id) DO NOTHING;
