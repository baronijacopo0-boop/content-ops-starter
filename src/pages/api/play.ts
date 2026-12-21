import type { NextApiRequest, NextApiResponse } from 'next';
import { dbConfigured, exec, one } from '../../server/db';
import { allow, rateLimit } from '../../server/http';

// Conta un ascolto reale (chiamato dal player quando un beat parte, una volta per beat per visita)
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!allow(req, res, ['POST']) || !rateLimit(req, res, 'play', 30, 60_000)) return;
    if (!dbConfigured()) return res.status(204).end();
    const slug = String(req.body?.slug || '');
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) return res.status(400).end();
    try {
        if (await one('SELECT id FROM beats WHERE slug = ?', [slug])) {
            await exec('INSERT INTO play_stats (beat_slug, day, plays) VALUES (?, CURDATE(), 1) ON DUPLICATE KEY UPDATE plays = plays + 1', [slug]);
        }
        res.status(204).end();
    } catch {
        res.status(204).end();
    }
}
