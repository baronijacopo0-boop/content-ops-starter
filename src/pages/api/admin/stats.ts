import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { query } from '../../../server/db';
import { fail } from '../../../server/http';
import { mailConfigured } from '../../../server/mail';
import { stripeConfigured } from '../../../server/stripe';

// Statistiche reali: ascolti registrati dal player e ordini pagati
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        const days = Math.min(365, Math.max(7, Number(req.query.days) || 30));
        const playsDaily = await query<any>('SELECT day, SUM(plays) AS plays FROM play_stats WHERE day >= DATE_SUB(CURDATE(), INTERVAL ? DAY) GROUP BY day ORDER BY day', [days]);
        const playsByBeat = await query<any>(
            `SELECT b.slug, b.title, COALESCE(SUM(CASE WHEN p.day >= DATE_SUB(CURDATE(), INTERVAL ? DAY) THEN p.plays END),0) AS recent, COALESCE(SUM(p.plays),0) AS total
             FROM beats b LEFT JOIN play_stats p ON p.beat_slug = b.slug GROUP BY b.slug, b.title ORDER BY total DESC`,
            [days]
        );
        const salesDaily = await query<any>(
            "SELECT DATE(paid_at) AS day, COUNT(*) AS orders, SUM(total_cents) AS revenue FROM orders WHERE status = 'paid' AND paid_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY) GROUP BY DATE(paid_at) ORDER BY day",
            [days]
        );
        const [totals] = await query<any>(
            "SELECT COUNT(*) AS orders, COALESCE(SUM(total_cents),0) AS revenue, COUNT(DISTINCT email) AS customers FROM orders WHERE status = 'paid'"
        );
        const byLicense = await query<any>(
            "SELECT i.license_name AS license, COUNT(*) AS sold, SUM(i.price_cents) AS gross FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.status = 'paid' GROUP BY i.license_name ORDER BY sold DESC"
        );
        const topBeats = await query<any>(
            "SELECT i.beat_title AS title, COUNT(*) AS sold FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.status = 'paid' GROUP BY i.beat_title ORDER BY sold DESC LIMIT 10"
        );
        const num = (rows: any[]) => rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v])));
        res.json({
            days,
            config: { stripe: stripeConfigured(), mail: mailConfigured(), storage: Boolean(process.env.STORAGE_DIR), site: process.env.SITE_URL || null },
            totals: { orders: Number(totals.orders), revenue: Number(totals.revenue), customers: Number(totals.customers) },
            playsDaily: num(playsDaily),
            playsByBeat: num(playsByBeat),
            salesDaily: num(salesDaily),
            byLicense: num(byLicense),
            topBeats: num(topBeats)
        });
    } catch (e) {
        fail(res, e, 'admin/stats');
    }
}
