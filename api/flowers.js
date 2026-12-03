import { createHash, randomBytes } from 'node:crypto';
import { getDb, purgeExpired, sendError, TTL_DAYS } from './_lib/store.js';

const PNG_B64_PREFIX = 'iVBORw0KGgo';        // PNG signature in base64
const DATA_URL_PREFIX = 'data:image/png;base64,';
const MAX_IMAGE_B64 = 600_000;                 // ~450 KB
const MAX_FLOWERS = 500;
const POSTS_PER_MINUTE = 12;

const num = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};


async function listFlowers(db) {
  await purgeExpired(db);
  const rows = await db`
    SELECT id, x, y, k, sd, kind, (extract(epoch from created_at) * 1000)::float8 AS t
    FROM flowers
    WHERE created_at >= now() - make_interval(days => ${TTL_DAYS})
    ORDER BY created_at ASC
    LIMIT ${MAX_FLOWERS}`;
  return rows;
}

async function createFlower(req, res, db) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Invalid request.' });
  }

  // --- validate image ---
  let b64 = typeof body.image === 'string' ? body.image : '';
  if (b64.startsWith(DATA_URL_PREFIX)) b64 = b64.slice(DATA_URL_PREFIX.length);
  if (!b64 || b64.length > MAX_IMAGE_B64 || !b64.startsWith(PNG_B64_PREFIX) || !/^[A-Za-z0-9+/]+=*$/.test(b64)) {
    return res.status(400).json({ error: 'That drawing could not be used.' });
  }

  // --- validate layout values ---
  const x = num(body.x, 0, 1), y = num(body.y, 0, 1);
  const k = num(body.k, 6, 24), sd = num(body.sd, 1, 10);
  const kind = body.kind === 'own' ? 'own' : 'outline';
  if (x === null || y === null || k === null || sd === null) {
    return res.status(400).json({ error: 'Invalid flower position.' });
  }

  // --- simple rate limit per visitor ---
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const bucket = createHash('sha256').update(ip).digest('hex').slice(0, 16);
  const minute = Math.floor(Date.now() / 60000);
  const [{ hits }] = await db`
    INSERT INTO rate_limits (bucket, minute, hits) VALUES (${bucket}, ${minute}, 1)
    ON CONFLICT (bucket, minute) DO UPDATE SET hits = rate_limits.hits + 1
    RETURNING hits`;
  db`DELETE FROM rate_limits WHERE minute < ${minute - 5}`.catch(() => {});
  if (hits > POSTS_PER_MINUTE) {
    return res.status(429).json({ error: 'Slow down a little and try again in a minute.' });
  }

  // --- remove expired flowers first, so an old drawing can be planted again ---
  await purgeExpired(db);

  // --- garden capacity ---
  const [{ n }] = await db`SELECT count(*)::int AS n FROM flowers`;
  if (n >= MAX_FLOWERS) {
    return res.status(409).json({ error: 'The garden is full right now. Please come back later.' });
  }

  // --- insert; an identical drawing is never stored twice ---
  const hash = createHash('sha256').update(b64).digest('hex');
  const id = Date.now().toString(36) + randomBytes(4).toString('hex');

  const inserted = await db`
    INSERT INTO flowers (id, image_hash, image, x, y, k, sd, kind)
    VALUES (${id}, ${hash}, ${b64}, ${x}, ${y}, ${k}, ${sd}, ${kind})
    ON CONFLICT (image_hash) DO NOTHING
    RETURNING id, x, y, k, sd, kind, (extract(epoch from created_at) * 1000)::float8 AS t`;

  if (inserted.length) return res.status(201).json({ flower: inserted[0], duplicate: false });

  const existing = await db`
    SELECT id, x, y, k, sd, kind, (extract(epoch from created_at) * 1000)::float8 AS t
    FROM flowers WHERE image_hash = ${hash}`;
  if (existing.length) return res.status(200).json({ flower: existing[0], duplicate: true });
  return res.status(409).json({ error: 'Please try again.' });
}

export default async function handler(req, res) {
  try {
    const db = await getDb();
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'GET') {
      const flowers = await listFlowers(db);
      return res.status(200).json({ flowers, now: Date.now() });
    }
    if (req.method === 'POST') {
      return await createFlower(req, res, db);
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return sendError(res, err);
  }
}
