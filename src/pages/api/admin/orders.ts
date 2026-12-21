import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { exec, json, query } from '../../../server/db';
import { fail } from '../../../server/http';
import { mailConfigured } from '../../../server/mail';
import { DOWNLOAD_DAYS, orderUrl, sendOrderEmail } from '../../../server/orders';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        if (req.method === 'GET') {
            const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : null;
            const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
            const where: string[] = [];
            const params: unknown[] = [];
            if (status) {
                where.push('o.status = ?');
                params.push(status);
            }
            if (q) {
                where.push('(o.email LIKE ? OR o.id LIKE ?)');
                params.push(`%${q}%`, `%${q}%`);
            }
            const orders = await query<any>(`SELECT o.* FROM orders o ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY o.created_at DESC LIMIT 300`, params);
            const items = orders.length
                ? await query<any>(`SELECT * FROM order_items WHERE order_id IN (${orders.map(() => '?').join(',')})`, orders.map((o) => o.id))
                : [];
            const customers = await query<any>(
                "SELECT email, COUNT(*) AS orders, SUM(total_cents) AS spent, MAX(paid_at) AS last FROM orders WHERE status = 'paid' GROUP BY email ORDER BY last DESC LIMIT 300"
            );
            return res.json({
                mail: mailConfigured(),
                orders: orders.map((o) => ({
                    id: o.id,
                    email: o.email,
                    status: o.status,
                    total: o.total_cents,
                    discount: o.discount_cents,
                    promo: o.promo_code,
                    offer: o.offer_name,
                    createdAt: o.created_at,
                    paidAt: o.paid_at,
                    emailSent: Boolean(o.email_sent_at),
                    stripe: o.stripe_payment_intent,
                    url: o.status === 'paid' ? orderUrl(o) : null,
                    items: items.filter((i) => i.order_id === o.id).map((i) => ({ title: i.beat_title, license: i.license_name, price: i.price_cents, deliver: json(i.deliver, []) }))
                })),
                customers: customers.map((c) => ({ email: c.email, orders: Number(c.orders), spent: Number(c.spent), last: c.last }))
            });
        }
        if (req.method === 'POST') {
            const { action, id } = req.body || {};
            if (action === 'resend') {
                const ok = await sendOrderEmail(String(id));
                return ok ? res.json({ ok: true }) : res.status(400).json({ error: 'Email non inviata: ordine non pagato o SMTP non configurato.' });
            }
            if (action === 'renew') {
                // Riattiva i download di un ordine pagato (nuova scadenza e contatori azzerati)
                await exec(
                    `UPDATE downloads d JOIN order_items i ON i.id = d.order_item_id JOIN orders o ON o.id = i.order_id
                     SET d.count = 0, d.expires_at = DATE_ADD(NOW(), INTERVAL ? DAY) WHERE o.id = ? AND o.status = 'paid'`,
                    [DOWNLOAD_DAYS, String(id)]
                );
                return res.json({ ok: true });
            }
        }
        res.status(405).end();
    } catch (e) {
        fail(res, e, 'admin/orders');
    }
}
