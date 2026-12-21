import fs from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { exec, json, one } from '../../../server/db';
import { rateLimit } from '../../../server/http';
import { mimeFor, privatePath } from '../../../server/storage';

// Download dei file originali: solo con token di un ordine pagato, entro scadenza e numero massimo
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') return res.status(405).end();
    if (!rateLimit(req, res, 'download', 60, 60_000)) return;
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    const token = String(req.query.token || '');
    if (!/^[a-f0-9]{48}$/.test(token)) return res.status(404).send('Link non valido');
    const d = await one<{ token: string; kind: string; count: number; max_count: number; expires_at: Date; status: string; beat_slug: string; files: unknown; order_id: string }>(
        `SELECT d.*, o.status, i.beat_slug, b.files, o.id AS order_id FROM downloads d
         JOIN order_items i ON i.id = d.order_item_id JOIN orders o ON o.id = i.order_id
         LEFT JOIN beats b ON b.slug = i.beat_slug WHERE d.token = ?`,
        [token]
    );
    if (!d || d.status !== 'paid') return res.status(404).send('Link non valido');
    if (new Date(d.expires_at) < new Date()) return res.status(410).send('Link scaduto: scrivimi e te lo rinnovo.');
    if (d.count >= d.max_count) return res.status(410).send('Hai raggiunto il numero massimo di download: scrivimi e te lo rinnovo.');
    const rel = json<Record<string, string>>(d.files, {})[d.kind];
    let full: string;
    try {
        full = rel ? privatePath(rel) : '';
    } catch {
        return res.status(404).send('File non trovato');
    }
    if (!full || !fs.existsSync(full)) return res.status(404).send('File non disponibile: scrivimi e te lo mando subito.');
    await exec('UPDATE downloads SET count = count + 1 WHERE token = ?', [token]);
    const stat = fs.statSync(full);
    const name = `${d.beat_slug}-prod-JSF-${d.kind}${path.extname(full)}`;
    res.setHeader('Content-Type', mimeFor(full));
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    fs.createReadStream(full).pipe(res);
}
export const config = { api: { responseLimit: false } };
