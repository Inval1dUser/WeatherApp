import pg from 'pg';

// One shared connection pool for the whole server
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// Removes sessions that have expired. index.ts runs this every hour.
export function deleteExpiredSessions() {
  return pool.query('DELETE FROM sessions WHERE expires_at < now()');
}
