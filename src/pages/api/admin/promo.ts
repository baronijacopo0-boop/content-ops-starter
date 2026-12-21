import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { exec, query } from '../../../server/db';
import { fail } from '../../../server/http';

// Codici sconto (kind=promo) e offerte automatiche/bundle (kind=offer)
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        if (req.method === 'GET') {
            return res.json({
                codes: await query('SELECT * FROM promo_codes ORDER BY created_at DESC'),
                offers: await query('SELECT * FROM offers ORDER BY min_items')
            });
        }
        const b = req.body || {};
        if (req.method === 'DELETE') {
            if (req.query.code) await exec('DELETE FROM promo_codes WHERE code = ?', [String(req.query.code)]);
            if (req.query.offer) await exec('DELETE FROM offers WHERE id = ?', [Number(req.query.offer)]);
            return res.json({ ok: true });
        }
        if (req.method !== 'POST') return res.status(405).end();
        if (b.type === 'offer') {
            const min = Math.round(Number(b.min_items));
            const pct = Math.round(Number(b.percent));
            if (!b.name?.trim() || !(min >= 2 && min <= 30) || !(pct >= 1 && pct <= 90)) return res.status(400).json({ error: 'Offerta: nome, da 2 a 30 beat, sconto 1–90%.' });
            if (b.id) await exec('UPDATE offers SET name=?, min_items=?, percent=?, active=? WHERE id=?', [b.name.trim().slice(0, 80), min, pct, b.active ? 1 : 0, Number(b.id)]);
            else await exec('INSERT INTO offers (name, min_items, percent, active) VALUES (?,?,?,?)', [b.name.trim().slice(0, 80), min, pct, b.active === false ? 0 : 1]);
            return res.json({ ok: true });
        }
        const code = String(b.code || '').trim().toUpperCase();
        if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return res.status(400).json({ error: 'Codice: 3–40 caratteri, lettere, numeri, - o _.' });
        if (!['percent', 'fixed'].includes(b.kind)) return res.status(400).json({ error: 'Tipo non valido' });
        const value = b.kind === 'percent' ? Math.round(Number(b.value)) : Math.round(Number(b.value) * 100);
        if (b.kind === 'percent' ? !(value >= 1 && value <= 100) : !(value >= 50)) return res.status(400).json({ error: 'Valore non valido (1–100% o almeno 0,50 €).' });
        const maxUses = b.max_uses === '' || b.max_uses == null ? null : Math.max(1, Math.round(Number(b.max_uses)));
        const expires = b.expires_at ? new Date(b.expires_at) : null;
        if (expires && isNaN(expires.getTime())) return res.status(400).json({ error: 'Data di scadenza non valida' });
        await exec(
            `INSERT INTO promo_codes (code, kind, value, active, expires_at, max_uses, min_items) VALUES (?,?,?,?,?,?,?)
             ON DUPLICATE KEY UPDATE kind=VALUES(kind), value=VALUES(value), active=VALUES(active), expires_at=VALUES(expires_at), max_uses=VALUES(max_uses), min_items=VALUES(min_items)`,
            [code, b.kind, value, b.active === false ? 0 : 1, expires, maxUses, Math.max(1, Math.round(Number(b.min_items) || 1))]
        );
        res.json({ ok: true });
    } catch (e) {
        fail(res, e, 'admin/promo');
    }
}
