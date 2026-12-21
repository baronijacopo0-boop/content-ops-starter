import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { getLicenses } from '../../../server/catalog';
import { exec } from '../../../server/db';
import { fail } from '../../../server/http';

const KINDS = ['mp3', 'wav', 'stems'];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        if (req.method === 'GET') return res.json(await getLicenses(true));
        if (req.method !== 'PUT') return res.status(405).end();
        const l = req.body || {};
        if (typeof l.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(l.id)) return res.status(400).json({ error: 'ID licenza non valido' });
        if (!l.name?.trim()) return res.status(400).json({ error: 'Nome obbligatorio' });
        const price = l.price === null || l.price === '' ? null : Number(l.price);
        if (price !== null && (!isFinite(price) || price < 0.5 || price > 100000)) return res.status(400).json({ error: 'Prezzo non valido (minimo 0,50 € o vuoto = su richiesta)' });
        const perks = (Array.isArray(l.perks) ? l.perks : []).map((p: unknown) => String(p).trim()).filter(Boolean).slice(0, 20);
        const deliver = (Array.isArray(l.deliver) ? l.deliver : []).filter((k: string) => KINDS.includes(k));
        await exec(
            `INSERT INTO licenses (id, name, price_cents, files_desc, perks, deliver, tagged, terms, highlight, active, sort) VALUES (?,?,?,?,?,?,?,?,?,?,?)
             ON DUPLICATE KEY UPDATE name=VALUES(name), price_cents=VALUES(price_cents), files_desc=VALUES(files_desc), perks=VALUES(perks), deliver=VALUES(deliver),
             tagged=VALUES(tagged), terms=VALUES(terms), highlight=VALUES(highlight), active=VALUES(active), sort=VALUES(sort)`,
            [
                l.id,
                String(l.name).trim().slice(0, 60),
                price === null ? null : Math.round(price * 100),
                String(l.files || '').slice(0, 255),
                JSON.stringify(perks),
                JSON.stringify(deliver),
                l.tagged ? 1 : 0,
                String(l.terms || '').slice(0, 10000) || null,
                l.highlight ? 1 : 0,
                l.active === false ? 0 : 1,
                Math.round(Number(l.sort) || 0)
            ]
        );
        res.json({ ok: true });
    } catch (e) {
        fail(res, e, 'admin/licenses');
    }
}
