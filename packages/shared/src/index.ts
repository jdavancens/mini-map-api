export type PublishJobStatus = 'queued' | 'running' | 'succeeded' | 'failed';

export interface Tileset {
  id: string;
  owner: string;
  currentVersion: number;
  minzoom: number;
  maxzoom: number;
  bounds: [number, number, number, number] | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublishJob {
  id: string;
  tilesetId: string;
  version: number;
  sourceS3Key: string;
  recipeS3Key: string;
  status: PublishJobStatus;
  error: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SlippyCoord {
  z: number;
  x: number;
  y: number;
}

/** Mapbox Vector Tiles API default cache headers */
export const TILE_CACHE_CONTROL = 'public, max-age=43200, s-maxage=300';
export const TILE_CONTENT_TYPE = 'application/vnd.mapbox-vector-tile';

export function tileUrl(tilesetId: string, z: number, x: number, y: number): string {
  return `/v4/${tilesetId}/${z}/${x}/${y}.mvt`;
}

export function sourceS3Key(tilesetId: string, version: number): string {
  return `sources/${tilesetId}/v${version}/source.ldgeojson`;
}

export function recipeS3Key(tilesetId: string, version: number): string {
  return `recipes/${tilesetId}/v${version}/recipe.json`;
}

export function mbtilesS3Key(tilesetId: string, version: number): string {
  return `tilesets/${tilesetId}/v${version}/tiles.mbtiles`;
}

export function extractedTileS3Key(
  tilesetId: string,
  version: number,
  z: number,
  x: number,
  y: number,
): string {
  return `tilesets/${tilesetId}/v${version}/tiles/${z}/${x}/${y}.mvt`;
}

export function isValidSlippyTile(z: number, x: number, y: number): boolean {
  if (!Number.isInteger(z) || z < 0 || z > 24) return false;
  const max = 2 ** z;
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < max && y >= 0 && y < max;
}
