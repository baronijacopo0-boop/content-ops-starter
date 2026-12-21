import type { NextApiRequest, NextApiResponse } from 'next';
import { dbConfigured, query } from '../../../server/db';
import { allow, fail, isEmail, rateLimit } from '../../../server/http';
import { esc, layout, mailConfigured, sendMail } from '../../../server/mail';
import { euro, orderUrl } from '../../../server/orders';

// Storico ordini del cliente: inviamo i link agli ordini pagati all'email indicata.
// La risposta è sempre la stessa, così non si può scoprire chi ha comprato.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!allow(req, res, ['POST']) || !rateLimit(req, res, 'lookup', 5, 15 * 60_000)) return;
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!isEmail(email)) return res.status(400).json({ error: 'Email non valida.' });
    if (!dbConfigured() || !mailConfigured()) return res.status(503).json({ error: 'Servizio non ancora attivo: scrivimi direttamente.' });
    try {
        const orders = await query<{ id: string; access_token: string; total_cents: number; paid_at: Date }>(
            "SELECT id, access_token, total_cents, paid_at FROM orders WHERE email = ? AND status = 'paid' ORDER BY paid_at DESC LIMIT 50",
            [email]
        );
        if (orders.length) {
            const list = orders
                .map((o) => `<li style="margin-bottom:8px"><a style="color:#4c8dff" href="${orderUrl(o)}">${esc(o.id)}</a> · ${new Date(o.paid_at).toLocaleDateString('it-IT')} · ${euro(o.total_cents)}</li>`)
                .join('');
            await sendMail(email, 'I tuoi ordini JSF', layout('I tuoi ordini', `<ul style="padding-left:18px">${list}</ul>`), orders.map((o) => `${o.id}: ${orderUrl(o)}`).join('\n'));
        }
        res.json({ ok: true });
    } catch (e) {
        fail(res, e, 'lookup');
    }
}
