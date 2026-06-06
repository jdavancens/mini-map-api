import type { FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { TILE_CACHE_CONTROL, TILE_CONTENT_TYPE } from '@mini-map-api/shared';

export function setTileCacheHeaders(reply: FastifyReply): void {
  reply.header('Cache-Control', TILE_CACHE_CONTROL);
}

export function setMvtHeaders(reply: FastifyReply): void {
  reply.header('Content-Type', TILE_CONTENT_TYPE);
  setTileCacheHeaders(reply);
}

export function sendTileJsonError(
  reply: FastifyReply,
  statusCode: number,
  message: string,
): FastifyReply {
  return reply
    .header('Cache-Control', TILE_CACHE_CONTROL)
    .type('application/json')
    .status(statusCode)
    .send({ message });
}

export async function validateAccessToken(
  pool: pg.Pool,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<boolean> {
  const token = (request.query as { access_token?: string }).access_token;

  if (!token) {
    sendTileJsonError(reply, 401, 'Missing access_token');
    return false;
  }

  const result = await pool.query(
    'SELECT token FROM tokens WHERE token = $1 AND $2 = ANY(scopes)',
    [token, 'tilesets:read'],
  );

  if (result.rowCount === 0) {
    sendTileJsonError(reply, 401, 'Invalid access_token');
    return false;
  }

  return true;
}
