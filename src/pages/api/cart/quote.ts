import type { NextApiRequest, NextApiResponse } from 'next';
import { dbConfigured } from '../../../server/db';
import { allow, fail, rateLimit } from '../../../server/http';
import { quote } from '../../../server/pricing';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!allow(req, res, ['POST']) || !rateLimit(req, res, 'quote', 60, 60_000)) return;
    if (!dbConfigured()) return res.status(503).json({ error: 'Negozio online non ancora attivo.' });
    try {
        res.json(await quote(req.body?.items, req.body?.promo));
    } catch (e) {
        fail(res, e, 'quote');
    }
}
