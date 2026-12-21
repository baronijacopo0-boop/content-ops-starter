import fs from 'fs';
import type { NextApiRequest, NextApiResponse } from 'next';
import { mediaPath, mimeFor } from '../../../server/storage';

// File pubblici caricati dal pannello (anteprime e artwork), con supporto Range per l'audio
export default function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end();
    const parts = ([] as string[]).concat(req.query.path || []);
    let full: string;
    try {
        full = mediaPath(parts.join('/'));
    } catch {
        return res.status(404).end();
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return res.status(404).end();
    const size = fs.statSync(full).size;
    res.setHeader('Content-Type', mimeFor(full));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const range = /bytes=(\d*)-(\d*)/.exec(String(req.headers.range || ''));
    if (range) {
        const start = range[1] ? Number(range[1]) : 0;
        const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start >= size || start > end) {
            res.setHeader('Content-Range', `bytes */${size}`);
            return res.status(416).end();
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', end - start + 1);
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(full, { start, end }).pipe(res);
    }
    res.setHeader('Content-Length', size);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(full).pipe(res);
}
export const config = { api: { responseLimit: false } };
