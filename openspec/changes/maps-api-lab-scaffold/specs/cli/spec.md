## ADDED Requirements

### Requirement: Upload command

The CLI SHALL provide `minimap-api upload <file> --tileset <id>` to upload LD-GeoJSON to MinIO.

#### Scenario: Successful upload

- **WHEN** the user runs upload with a valid file and tileset ID
- **THEN** the file is stored in MinIO at the sources key path and the CLI prints the S3 key

### Requirement: Publish command

The CLI SHALL provide `minimap-api publish --tileset <id> --recipe <path>` to enqueue a publish job.

#### Scenario: Successful publish enqueue

- **WHEN** the user runs publish with a registered tileset and recipe file
- **THEN** the recipe is uploaded to MinIO, a job row is created, and the job ID is printed

### Requirement: Status command

The CLI SHALL provide `minimap-api status <job-id>` to query publish job status.

#### Scenario: Status lookup

- **WHEN** the user runs status with a valid job ID
- **THEN** the CLI prints the job status and tileset ID
