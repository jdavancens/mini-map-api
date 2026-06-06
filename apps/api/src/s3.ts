import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';

const cacheDir = process.env.MBTILES_CACHE_DIR ?? '/tmp/mbtiles-cache';
const localPathByKey = new Map<string, string>();

export function createS3Client(): S3Client {
  return new S3Client({
    endpoint: process.env.S3_ENDPOINT ?? 'http://minio:9000',
    region: process.env.S3_REGION ?? 'us-east-1',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY ?? 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY ?? 'minioadmin',
    },
    forcePathStyle: true,
  });
}

export function s3Bucket(): string {
  return process.env.S3_BUCKET ?? 'mini-map-api';
}

export async function ensureMbtilesLocal(s3Key: string): Promise<string> {
  const cached = localPathByKey.get(s3Key);
  if (cached) {
    return cached;
  }

  await mkdir(cacheDir, { recursive: true });
  const safeName = s3Key.replace(/[^a-zA-Z0-9._-]/g, '_');
  const localPath = join(cacheDir, safeName);

  const client = createS3Client();
  const response = await client.send(
    new GetObjectCommand({ Bucket: s3Bucket(), Key: s3Key }),
  );
  if (!response.Body) {
    throw new Error(`Empty S3 response for ${s3Key}`);
  }

  await pipeline(response.Body as NodeJS.ReadableStream, createWriteStream(localPath));
  localPathByKey.set(s3Key, localPath);
  return localPath;
}
