import 'dotenv/config';
import pg from 'pg';
import { createApp } from './app.js';

const { Pool } = pg;
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL must be configured before starting Trip Tracker.');
  process.exit(1);
}
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 20000,
  query_timeout: 10000,
  keepAlive: true
});
db.on('error', error => console.error('Idle database connection lost; pool will reconnect as needed', { code: error.code || error.name }));
const server = createApp(db).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Trip Tracker listening'));
let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();
  server.close(async () => {
    try { await db.end(); clearTimeout(deadline); process.exit(0); }
    catch { process.exit(1); }
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
