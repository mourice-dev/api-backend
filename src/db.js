import pg from 'pg';
const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Managed PostgreSQL providers require TLS in production; local Postgres usually does not.
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : undefined,
  max: process.env.VERCEL ? 1 : 10
});
pool.on('error', (err) => console.error('Unexpected PostgreSQL error', err));
