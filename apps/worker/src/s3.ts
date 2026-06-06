import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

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

export async function downloadObject(
  client: S3Client,
  bucket: string,
  key: string,
  destPath: string,
): Promise<void> {
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!response.Body) {
    throw new Error(`Empty S3 response for s3://${bucket}/${key}`);
  }
  await pipeline(response.Body as NodeJS.ReadableStream, createWriteStream(destPath));
}

export async function uploadFile(
  client: S3Client,
  bucket: string,
  key: string,
  filePath: string,
): Promise<void> {
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: createReadStream(filePath),
      ContentType: 'application/octet-stream',
    }),
  );
}
