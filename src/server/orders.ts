import { exec, json, one, query, tx } from './db';
import { esc, layout, mailConfigured, sendMail } from './mail';
import { randomId } from './storage';
import { siteUrl } from './stripe';

export const DOWNLOAD_DAYS = 30;
export const DOWNLOAD_MAX = 10;

export type OrderRow = {
    id: string; access_token: string; email: string; name: string | null; status: string; subtotal_cents: number; discount_cents: number;
    total_cents: number; promo_code: string | null; offer_name: string | null; stripe_session_id: string | null; stripe_payment_intent: string | null;
    email_sent_at: Date | null; created_at: Date; paid_at: Date | null;
};
export type ItemRow = { id: number; order_id: string; beat_slug: string; beat_title: string; license_id: string; license_name: string; license_terms: string | null; price_cents: number; deliver: unknown };

export const newOrderId = () => `JSF-${Date.now().toString(36).toUpperCase()}-${randomId(3).toUpperCase()}`;
export const orderUrl = (o: { id: string; access_token: string }) => `${siteUrl()}/ordine/${encodeURIComponent(o.id)}/?t=${o.access_token}`;
export const euro = (c: number) => `€${(c / 100).toFixed(2).replace('.', ',')}`;

const kindLabel: Record<string, string> = { mp3: 'MP3', wav: 'WAV', stems: 'Multitraccia (stems)' };
export const labelFor = (k: string) => kindLabel[k] ?? k.toUpperCase();

export async function getOrderWithItems(id: string) {
    const order = await one<OrderRow>('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return null;
    const items = await query<ItemRow>('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [id]);
    const downloads = items.length
        ? await query<{ token: string; order_item_id: number; kind: string; count: number; max_count: number; expires_at: Date }>(
              `SELECT * FROM downloads WHERE order_item_id IN (${items.map(() => '?').join(',')})`,
              items.map((i) => i.id)
          )
        : [];
    return { order, items, downloads };
}

// Pagamento confermato (webhook Stripe o verifica dalla pagina ordine). Idempotente.
export async function markPaid(orderId: string, paymentIntent: string | null, amountTotal: number | null) {
    const changed = await tx(async (q) => {
        const [o] = await q<OrderRow>('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
        if (!o || o.status === 'paid') return false;
        if (amountTotal !== null && amountTotal !== o.total_cents) throw new Error(`Importo non corrispondente per ${orderId}`);
        await q('UPDATE orders SET status = ?, paid_at = NOW(), stripe_payment_intent = ? WHERE id = ?', ['paid', paymentIntent, orderId]);
        if (o.promo_code) await q('UPDATE promo_codes SET uses = uses + 1 WHERE code = ?', [o.promo_code]);
        const items = await q<ItemRow>('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
        for (const it of items) {
            for (const kind of json<string[]>(it.deliver, [])) {
                await q('INSERT INTO downloads (token, order_item_id, kind, max_count, expires_at) VALUES (?,?,?,?, DATE_ADD(NOW(), INTERVAL ? DAY))', [
                    randomId(24),
                    it.id,
                    kind,
                    DOWNLOAD_MAX,
                    DOWNLOAD_DAYS
                ]);
            }
        }
        return true;
    });
    if (changed) await sendOrderEmail(orderId).catch((e) => console.error('[ordine] email non inviata', orderId, e.message));
    return changed;
}

export async function sendOrderEmail(orderId: string) {
    if (!mailConfigured()) return false;
    const data = await getOrderWithItems(orderId);
    if (!data || data.order.status !== 'paid') return false;
    const { order, items } = data;
    const link = orderUrl(order);
    const rows = items
        .map(
            (it) => `<tr><td style="padding:10px 0;border-bottom:1px solid #1d2a4a"><strong style="color:#fbf5e0;text-transform:uppercase">${esc(it.beat_title)}</strong><br>
<span style="color:#8fa3c7">Licenza ${esc(it.license_name)} · ${json<string[]>(it.deliver, []).map(labelFor).join(' + ')}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px solid #1d2a4a;color:#4c8dff;font-weight:bold">${euro(it.price_cents)}</td></tr>`
        )
        .join('');
    const terms = items
        .filter((it) => it.license_terms)
        .map((it) => `<p style="margin:0 0 10px"><strong>${esc(it.beat_title)} – ${esc(it.license_name)}</strong><br>${esc(it.license_terms!).replace(/\n/g, '<br>')}</p>`)
        .join('');
    const html = layout(
        'Grazie, i tuoi beat sono pronti',
        `<p>Ordine <strong>${esc(order.id)}</strong> del ${new Date(order.paid_at ?? order.created_at).toLocaleDateString('it-IT')} intestato a ${esc(order.email)}.</p>
<table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0">${rows}
${order.discount_cents ? `<tr><td style="padding:8px 0;color:#8fa3c7">Sconto</td><td align="right" style="color:#8fa3c7">-${euro(order.discount_cents)}</td></tr>` : ''}
<tr><td style="padding:8px 0;font-weight:bold">Totale pagato</td><td align="right" style="font-weight:bold">${euro(order.total_cents)}</td></tr></table>
<p style="margin:24px 0"><a href="${link}" style="background:#4c8dff;color:#050a16;padding:14px 22px;text-decoration:none;font-weight:bold;text-transform:uppercase;letter-spacing:1px">Scarica i file</a></p>
<p style="color:#8fa3c7;font-size:13px">I link valgono ${DOWNLOAD_DAYS} giorni, massimo ${DOWNLOAD_MAX} download per file. Conserva questa email: è la prova della tua licenza.</p>
${terms ? `<h2 style="font-size:16px;text-transform:uppercase;margin-top:28px">Condizioni di licenza</h2>${terms}` : ''}
<p style="margin-top:24px">Credit obbligatorio nei titoli e nelle descrizioni: <strong>prod. JSF</strong>.</p>`
    );
    const text = `Ordine ${order.id} – totale ${euro(order.total_cents)}\n${items.map((i) => `- ${i.beat_title} (${i.license_name}) ${euro(i.price_cents)}`).join('\n')}\n\nScarica i file: ${link}\nI link valgono ${DOWNLOAD_DAYS} giorni.`;
    await sendMail(order.email, `I tuoi beat JSF – ordine ${order.id}`, html, text);
    await exec('UPDATE orders SET email_sent_at = NOW() WHERE id = ?', [order.id]);
    return true;
}
