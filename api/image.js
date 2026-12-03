import { getDb, sendError, TTL_DAYS } from './_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const id = String(req.query?.id || '');
    if (!/^[a-z0-9]{6,40}$/.test(id)) return res.status(400).json({ error: 'Invalid id' });

    const db = await getDb();
    const rows = await db`
      SELECT image FROM flowers
      WHERE id = ${id} AND created_at >= now() - make_interval(days => ${TTL_DAYS})`;
    if (!rows.length) return res.status(404).json({ error: 'Not found' });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
    return res.status(200).send(Buffer.from(rows[0].image, 'base64'));
  } catch (err) {
    return sendError(res, err);
  }
}
