## ADDED Requirements

### Requirement: Publish job lifecycle

The system SHALL track publish jobs in Postgres with statuses: `queued`, `running`, `succeeded`, `failed`.

#### Scenario: Job enqueued

- **WHEN** the CLI runs `publish` for a tileset
- **THEN** a row is inserted in `publish_jobs` with status `queued` and a BullMQ job is enqueued

#### Scenario: Worker processes job (scaffold)

- **WHEN** the worker dequeues a publish job
- **THEN** it updates status to `running`, then `succeeded` (without tippecanoe in scaffold phase)

#### Scenario: Job status query

- **WHEN** the CLI runs `status <job-id>`
- **THEN** it returns the current job status from Postgres

### Requirement: Tileset registry

The system SHALL store tilesets in Postgres with `id`, `owner`, `current_version`, zoom range, and bounds.

#### Scenario: Tileset registered on publish

- **WHEN** a publish job is created for a new tileset
- **THEN** a tileset row exists or is updated in the registry

### Requirement: S3 key layout

Sources, recipes, and tile outputs SHALL use the documented key convention under the `mini-map-api` bucket.

#### Scenario: Source upload

- **WHEN** the CLI uploads a source file
- **THEN** the object is stored at `sources/{tileset_id}/v{version}/source.ldgeojson`
