## ADDED Requirements

### Requirement: Health endpoint

The API SHALL expose `GET /health` returning HTTP 200 when the service is running.

#### Scenario: Health check succeeds

- **WHEN** a client requests `GET /health`
- **THEN** the response status is 200

### Requirement: Vector tile URL contract

The API SHALL accept tile requests at `GET /v4/:tileset/:z/:x/:y.mvt` with optional `access_token` query parameter, matching Mapbox Vector Tiles API URL shape.

#### Scenario: Missing access token

- **WHEN** a client requests a tile without `access_token`
- **THEN** the response status is 401

#### Scenario: Invalid access token

- **WHEN** a client requests a tile with an unknown `access_token`
- **THEN** the response status is 401

#### Scenario: Unknown tileset

- **WHEN** a client requests a tile with a valid token but unknown tileset ID
- **THEN** the response status is 404

#### Scenario: Tile not yet implemented

- **WHEN** a client requests a tile for a registered tileset (scaffold phase)
- **THEN** the response status is 501 with a JSON body indicating MVT serving is pending milestone M2

### Requirement: Cache-Control headers on tile responses

Tile responses SHALL include Mapbox-like cache headers: `Cache-Control: public, max-age=43200, s-maxage=300` and `Content-Type: application/vnd.mapbox-vector-tile` where applicable.

#### Scenario: Tile response headers

- **WHEN** any tile route handler responds (including 404/501)
- **THEN** the response includes the standard tile cache and content-type headers
