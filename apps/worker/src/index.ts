import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { Worker } from 'bullmq';
import pg from 'pg';

const execAsync = promisify(exec);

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

    // Scaffold: skip tippecanoe execution (M1 will add real tiling)
    const tippecanoeCheck = await execAsync('tippecanoe --version')
      .then(({ stdout }) => stdout.trim())
      .catch(() => 'not available');

    console.log('[worker] tippecanoe:', tippecanoeCheck);
    console.log('[worker] Skipping tiling in scaffold phase');

    await updateJobStatus(jobId, 'succeeded');
    return { status: 'succeeded', tilesetId, version };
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
