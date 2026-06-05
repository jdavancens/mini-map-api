import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { isValidSlippyTile } from '@mini-map-api/shared';
import { setTileHeaders, validateAccessToken } from '../middleware/auth.js';

interface TileParams {
  tileset: string;
  z: string;
  x: string;
  y: string;
}

export async function registerTileRoutes(app: FastifyInstance, pool: pg.Pool): Promise<void> {
  app.get<{ Params: TileParams }>(
    '/v4/:tileset/:z/:x/:y.mvt',
    async (request, reply) => {
      if (!(await validateAccessToken(pool, request, reply))) {
        return;
      }

      const { tileset, z: zStr, x: xStr, y: yStr } = request.params;
      const z = Number(zStr);
      const x = Number(xStr);
      const y = Number(yStr);

      setTileHeaders(reply);

      if (!isValidSlippyTile(z, x, y)) {
        return reply.status(400).send({ message: 'Invalid tile coordinates' });
      }

      const tilesetResult = await pool.query('SELECT id FROM tilesets WHERE id = $1', [tileset]);

      if (tilesetResult.rowCount === 0) {
        return reply.status(404).send({ message: 'Tileset not found' });
      }

      return reply.status(501).send({
        message: 'MVT serving not implemented yet',
        milestone: 'M2',
        tileset,
        z,
        x,
        y,
      });
    },
  );
}
