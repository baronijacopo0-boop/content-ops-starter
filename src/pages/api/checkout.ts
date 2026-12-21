import type { NextApiRequest, NextApiResponse } from 'next';
import { dbConfigured, exec } from '../../server/db';
import { allow, fail, isEmail, rateLimit } from '../../server/http';
import { newOrderId } from '../../server/orders';
import { quote } from '../../server/pricing';
import { randomId } from '../../server/storage';
import { siteUrl, stripe, stripeConfigured } from '../../server/stripe';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!allow(req, res, ['POST']) || !rateLimit(req, res, 'checkout', 10, 60_000)) return;
    if (!dbConfigured() || !stripeConfigured())
        return res.status(503).json({ error: 'I pagamenti online non sono ancora attivi: scrivimi su WhatsApp, Instagram o email.' });
    const { items, email, promo, acceptTerms, name } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ error: 'Inserisci un’email valida: ti mando lì licenza e download.' });
    if (acceptTerms !== true) return res.status(400).json({ error: 'Devi accettare le condizioni di licenza.' });
    try {
        const q = await quote(items, promo);
        if (q.errors.length) return res.status(409).json({ error: q.errors.join(' '), quote: q });
        if (promo && q.promoError) return res.status(409).json({ error: q.promoError, quote: q });
        if (!q.lines.length) return res.status(400).json({ error: 'Il carrello è vuoto.' });

        const id = newOrderId();
        const token = randomId(32);
        await exec(
            'INSERT INTO orders (id, access_token, email, name, status, subtotal_cents, discount_cents, total_cents, promo_code, offer_name) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [
                id,
                token,
                email.trim().toLowerCase(),
                typeof name === 'string' ? name.slice(0, 120) : null,
                'pending',
                q.subtotalCents,
                q.discountCents,
                q.totalCents,
                q.promo?.code ?? null,
                q.offer?.name ?? null
            ]
        );
        for (const l of q.lines) {
            await exec(
                'INSERT INTO order_items (order_id, beat_slug, beat_title, license_id, license_name, license_terms, price_cents, deliver) VALUES (?,?,?,?,?,?,?,?)',
                [id, l.slug, l.title, l.license, l.licenseName, l.terms, l.priceCents, JSON.stringify(l.deliver)]
            );
        }

        // Lo sconto è distribuito sulle righe in proporzione, così Stripe mostra il totale corretto
        let left = q.discountCents;
        const lineItems = q.lines.map((l, i) => {
            const share = i === q.lines.length - 1 ? left : Math.floor((q.discountCents * l.priceCents) / q.subtotalCents);
            left -= share;
            return {
                quantity: 1,
                price_data: {
                    currency: 'eur',
                    unit_amount: l.priceCents - share,
                    product_data: { name: `${l.title} – Licenza ${l.licenseName}`, description: 'prod. JSF · download digitale' }
                }
            };
        });

        const base = siteUrl();
        let session;
        try {
            session = await stripe().checkout.sessions.create({
                mode: 'payment',
                customer_email: email.trim().toLowerCase(),
                line_items: lineItems,
                client_reference_id: id,
                metadata: { order_id: id },
                payment_intent_data: { metadata: { order_id: id } },
                locale: 'it',
                success_url: `${base}/ordine/${encodeURIComponent(id)}/?t=${token}&session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${base}/carrello/?annullato=1`,
                expires_at: Math.floor(Date.now() / 1000) + 1800
            });
        } catch (e) {
            await exec("UPDATE orders SET status = 'failed' WHERE id = ?", [id]);
            console.error('[checkout] Stripe', (e as Error).message);
            return res.status(502).json({ error: 'Il servizio di pagamento non risponde: riprova tra poco o scrivimi direttamente.' });
        }
        await exec('UPDATE orders SET stripe_session_id = ? WHERE id = ?', [session.id, id]);
        res.json({ url: session.url });
    } catch (e) {
        fail(res, e, 'checkout');
    }
}
