import { Worker } from 'bullmq';
import pg from 'pg';
import { createS3Client } from './s3.js';
import { runPublishPipeline } from './publish.js';

const { Pool } = pg;

interface PublishJobData {
  jobId: string;
  tilesetId: string;
  version: number;
  sourceS3Key: string;
  recipeS3Key: string;
}

const redisUrl = process.env.REDIS_URL ?? 'redis://redis:6379';
const databaseUrl = process.env.DATABASE_URL;
const queueName = process.env.PUBLISH_QUEUE_NAME ?? 'publish-tileset';

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

const pool = new Pool({ connectionString: databaseUrl });
const s3 = createS3Client();

async function updateJobStatus(
  jobId: string,
  status: 'running' | 'succeeded' | 'failed',
  error?: string,
): Promise<void> {
  await pool.query(
    `UPDATE publish_jobs SET status = $1, error = $2, updated_at = NOW() WHERE id = $3`,
    [status, error ?? null, jobId],
  );
}

async function flipCurrentVersion(tilesetId: string, version: number): Promise<void> {
  await pool.query(
    `UPDATE tilesets SET current_version = $1, updated_at = NOW() WHERE id = $2`,
    [version, tilesetId],
  );
}

const worker = new Worker<PublishJobData>(
  queueName,
  async (job) => {
    const { jobId, tilesetId, version, sourceS3Key, recipeS3Key } = job.data;

    console.log('[worker] Processing publish job', {
      jobId,
      tilesetId,
      version,
      sourceS3Key,
      recipeS3Key,
    });

    await updateJobStatus(jobId, 'running');

    const outputKey = await runPublishPipeline(
      s3,
      sourceS3Key,
      recipeS3Key,
      tilesetId,
      version,
    );

    await flipCurrentVersion(tilesetId, version);
    await updateJobStatus(jobId, 'succeeded');

    console.log('[worker] Published', { tilesetId, version, outputKey });
    return { status: 'succeeded', tilesetId, version, outputKey };
  },
  { connection: { url: redisUrl, maxRetriesPerRequest: null } },
);

worker.on('failed', async (job, err) => {
  console.error('[worker] Job failed', job?.id, err.message);
  if (job?.data?.jobId) {
    await updateJobStatus(job.data.jobId, 'failed', err.message);
  }
});

worker.on('completed', (job) => {
  console.log('[worker] Job completed', job.id);
});

console.log(`[worker] Listening on queue "${queueName}"`);

process.on('SIGTERM', async () => {
  await worker.close();
  await pool.end();
  process.exit(0);
});
