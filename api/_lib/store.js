import { neon } from '@neondatabase/serverless';

/* Flowers live in the garden for exactly 7 days, then disappear. */
export const TTL_DAYS = 7;

let sql;
let ready;

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    const err = new Error('Storage is not configured');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }
  if (!sql) sql = neon(url);
  return sql;
}

/* Creates the tables the first time the API runs (safe to run repeatedly). */
export async function getDb() {
  const db = getSql();
  if (!ready) {
    ready = (async () => {
      await db`CREATE TABLE IF NOT EXISTS flowers (
        id          TEXT PRIMARY KEY,
        image_hash  TEXT NOT NULL UNIQUE,
        image       TEXT NOT NULL,
        x           REAL NOT NULL,
        y           REAL NOT NULL,
        k           REAL NOT NULL,
        sd          REAL NOT NULL,
        kind        TEXT NOT NULL DEFAULT 'outline',
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await db`CREATE INDEX IF NOT EXISTS flowers_created_idx ON flowers (created_at)`;
      await db`CREATE TABLE IF NOT EXISTS rate_limits (
        bucket  TEXT NOT NULL,
        minute  BIGINT NOT NULL,
        hits    INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (bucket, minute)
      )`;
    })().catch((e) => { ready = undefined; throw e; });
  }
  await ready;
  return db;
}

/* Deletes flowers older than 7 days. */
export async function purgeExpired(db) {
  await db`DELETE FROM flowers WHERE created_at < now() - make_interval(days => ${TTL_DAYS})`;
}

export function sendError(res, err) {
  if (err && err.code === 'NOT_CONFIGURED') {
    console.error('Missing DATABASE_URL');
    return res.status(503).json({ error: 'The garden is not available right now.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
