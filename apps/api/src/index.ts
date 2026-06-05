import Fastify from 'fastify';
import pg from 'pg';
import { registerTileRoutes } from './routes/tiles.js';

const { Pool } = pg;

const port = Number(process.env.API_PORT ?? 3000);
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

const pool = new Pool({ connectionString: databaseUrl });

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok' }));

await registerTileRoutes(app, pool);

const start = async () => {
  try {
    await pool.query('SELECT 1');
    await app.listen({ port, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
