import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL ?? 'redis://redis:6379';
const queueName = process.env.PUBLISH_QUEUE_NAME ?? 'publish-tileset';

const payload = JSON.parse(process.argv[2] ?? '{}');

const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
const queue = new Queue(queueName, { connection });

await queue.add('publish', payload, { jobId: payload.jobId });

await queue.close();
await connection.quit();

console.log('Enqueued job', payload.jobId);
