import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { isValidSlippyTile, mbtilesS3Key } from '@mini-map-api/shared';
import { sendTileJsonError, setMvtHeaders, validateAccessToken } from '../middleware/auth.js';
import { ensureMbtilesLocal } from '../s3.js';
import { readMvtTile } from '../mbtiles.js';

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

      if (!isValidSlippyTile(z, x, y)) {
        return sendTileJsonError(reply, 400, 'Invalid tile coordinates');
      }

      const tilesetResult = await pool.query(
        'SELECT id, current_version FROM tilesets WHERE id = $1',
        [tileset],
      );

      if (tilesetResult.rowCount === 0) {
        return sendTileJsonError(reply, 404, 'Tileset not found');
      }

      const currentVersion = tilesetResult.rows[0].current_version as number;
      if (currentVersion === 0) {
        return sendTileJsonError(reply, 404, 'Tileset not published');
      }

      try {
        const mbtilesKey = mbtilesS3Key(tileset, currentVersion);
        const localPath = await ensureMbtilesLocal(mbtilesKey);
        const tile = readMvtTile(localPath, z, x, y);

        if (!tile) {
          return sendTileJsonError(reply, 404, 'Tile not found');
        }

        setMvtHeaders(reply);
        return reply.status(200).send(tile);
      } catch (err) {
        request.log.error(err, 'Failed to serve tile');
        return sendTileJsonError(reply, 404, 'Tile not found');
      }
    },
  );
}
