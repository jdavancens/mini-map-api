import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import type { S3Client } from '@aws-sdk/client-s3';
import { mbtilesS3Key } from '@mini-map-api/shared';
import { downloadObject, s3Bucket, uploadFile } from './s3.js';
import { parseRecipe } from './recipe.js';

const execFileAsync = promisify(execFile);

export async function runPublishPipeline(
  client: S3Client,
  sourceS3Key: string,
  recipeS3Key: string,
  tilesetId: string,
  version: number,
): Promise<string> {
  const workDir = await mkdtemp(join(tmpdir(), 'publish-'));
  const sourcePath = join(workDir, 'source.ldgeojson');
  const recipePath = join(workDir, 'recipe.json');
  const mbtilesPath = join(workDir, 'tiles.mbtiles');

  try {
    const bucket = s3Bucket();
    await downloadObject(client, bucket, sourceS3Key, sourcePath);
    await downloadObject(client, bucket, recipeS3Key, recipePath);

    const recipeJson = JSON.parse(await readFile(recipePath, 'utf8')) as unknown;
    const { layerName, minzoom, maxzoom } = parseRecipe(recipeJson);

    await execFileAsync(
      'tippecanoe',
      [
        '-o',
        mbtilesPath,
        '-l',
        layerName,
        '-z',
        String(maxzoom),
        '-Z',
        String(minzoom),
        '--force',
        '--no-tile-compression',
        sourcePath,
      ],
      { maxBuffer: 16 * 1024 * 1024 },
    );

    const outputKey = mbtilesS3Key(tilesetId, version);
    await uploadFile(client, bucket, outputKey, mbtilesPath);
    return outputKey;
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}
