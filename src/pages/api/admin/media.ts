import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { fail } from '../../../server/http';
import { parseMultipart } from '../../../server/upload';

export const config = { api: { bodyParser: false } };

// Caricamento immagini per i contenuti del sito (foto della hero, foto in "Chi sono")
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    if (req.method !== 'POST') return res.status(405).end();
    try {
        const { files } = await parseMultipart(req, { image: { area: 'media', folder: 'site', exts: ['.jpg', '.jpeg', '.png', '.webp'], maxMb: 12 } });
        if (!files.image) return res.status(400).json({ error: 'Nessuna immagine ricevuta' });
        res.json({ ok: true, url: `/media/${files.image.rel}` });
    } catch (e) {
        if (e instanceof Error && /Formato|troppo grande/.test(e.message)) return res.status(400).json({ error: e.message });
        fail(res, e, 'admin/media');
    }
}
