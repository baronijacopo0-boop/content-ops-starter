import type { NextApiRequest, NextApiResponse } from 'next';
import type Stripe from 'stripe';
import { exec, one } from '../../../server/db';
import { markPaid } from '../../../server/orders';
import { stripe } from '../../../server/stripe';

// Stripe deve leggere il corpo grezzo per verificare la firma
export const config = { api: { bodyParser: false } };

const raw = (req: NextApiRequest) =>
    new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        req.on('data', (c) => chunks.push(Buffer.from(c)));
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret || !process.env.STRIPE_SECRET_KEY) return res.status(503).end();
    let event: Stripe.Event;
    try {
        event = stripe().webhooks.constructEvent(await raw(req), String(req.headers['stripe-signature'] || ''), secret);
    } catch (e) {
        console.warn('[webhook] firma non valida', (e as Error).message);
        return res.status(400).send('Firma non valida');
    }
    try {
        // Ogni evento viene elaborato una sola volta
        const dup = await one('SELECT id FROM stripe_events WHERE id = ?', [event.id]);
        if (dup) return res.json({ received: true, duplicate: true });

        if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
            const s = event.data.object as Stripe.Checkout.Session;
            const orderId = s.metadata?.order_id || s.client_reference_id;
            if (orderId && s.payment_status === 'paid') {
                await markPaid(orderId, typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? null, s.amount_total);
            }
        } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
            const s = event.data.object as Stripe.Checkout.Session;
            const orderId = s.metadata?.order_id || s.client_reference_id;
            if (orderId) await exec("UPDATE orders SET status = ? WHERE id = ? AND status = 'pending'", [event.type.endsWith('expired') ? 'expired' : 'failed', orderId]);
        } else if (event.type === 'charge.refunded') {
            const c = event.data.object as Stripe.Charge;
            const pi = typeof c.payment_intent === 'string' ? c.payment_intent : c.payment_intent?.id;
            if (pi && c.refunded) await exec("UPDATE orders SET status = 'refunded' WHERE stripe_payment_intent = ?", [pi]);
        }
        await exec('INSERT IGNORE INTO stripe_events (id) VALUES (?)', [event.id]);
        res.json({ received: true });
    } catch (e) {
        console.error('[webhook]', e);
        res.status(500).send('Errore');
    }
}
