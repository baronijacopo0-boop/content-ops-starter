import { getBeat, getLicenses } from './catalog';
import { one, query } from './db';

export type CartItem = { slug: string; license: string };
export type QuoteLine = { slug: string; title: string; license: string; licenseName: string; priceCents: number; deliver: string[]; terms: string | null };
export type Quote = {
    lines: QuoteLine[];
    subtotalCents: number;
    discountCents: number;
    totalCents: number;
    offer: { name: string; percent: number } | null;
    promo: { code: string; label: string } | null;
    promoError: string | null;
    errors: string[];
};

const MAX_ITEMS = 30;
const STRIPE_MIN = 50; // Stripe richiede almeno 0,50 €

type PromoRow = { code: string; kind: 'percent' | 'fixed'; value: number; active: number; expires_at: Date | null; max_uses: number | null; uses: number; min_items: number };

// I prezzi si calcolano SEMPRE sul server dal database: il carrello del browser contiene solo beat e licenza
export async function quote(items: CartItem[], promoCode?: string | null): Promise<Quote> {
    const errors: string[] = [];
    const licenses = await getLicenses();
    const seen = new Set<string>();
    const lines: QuoteLine[] = [];
    for (const it of (Array.isArray(items) ? items : []).slice(0, MAX_ITEMS)) {
        if (typeof it?.slug !== 'string' || typeof it?.license !== 'string') continue;
        if (seen.has(it.slug)) {
            errors.push(`"${it.slug}" è nel carrello più di una volta: tieni una sola licenza per beat.`);
            continue;
        }
        seen.add(it.slug);
        const found = await getBeat(it.slug);
        const lic = licenses.find((l) => l.id === it.license);
        if (!found || !lic) {
            errors.push(`Un beat o una licenza non sono più disponibili (${it.slug}).`);
            continue;
        }
        if (!found.beat.buyable?.includes(lic.id) || lic.price === null) {
            errors.push(`${found.beat.title}: la licenza ${lic.name} non si può acquistare online, scrivimi direttamente.`);
            continue;
        }
        lines.push({
            slug: found.beat.slug,
            title: found.beat.title,
            license: lic.id,
            licenseName: lic.name,
            priceCents: Math.round(lic.price * 100),
            deliver: lic.deliver ?? [],
            terms: lic.terms ?? null
        });
    }
    const subtotalCents = lines.reduce((s, l) => s + l.priceCents, 0);

    // Offerta automatica (bundle): la migliore attiva in base al numero di beat
    const offers = await query<{ name: string; min_items: number; percent: number }>(
        'SELECT name, min_items, percent FROM offers WHERE active = 1 AND min_items <= ? ORDER BY percent DESC LIMIT 1',
        [lines.length]
    );
    const offer = lines.length && offers[0] ? { name: offers[0].name, percent: Math.min(90, Math.max(0, offers[0].percent)) } : null;
    let discount = offer ? Math.round((subtotalCents * offer.percent) / 100) : 0;

    let promo: Quote['promo'] = null;
    let promoError: string | null = null;
    const code = (promoCode || '').trim().toUpperCase();
    if (code) {
        const p = await one<PromoRow>('SELECT * FROM promo_codes WHERE code = ?', [code]);
        if (!p || !p.active) promoError = 'Codice non valido.';
        else if (p.expires_at && new Date(p.expires_at) < new Date()) promoError = 'Codice scaduto.';
        else if (p.max_uses !== null && p.uses >= p.max_uses) promoError = 'Codice esaurito.';
        else if (lines.length < p.min_items) promoError = `Il codice vale da ${p.min_items} beat in su.`;
        else {
            const base = subtotalCents - discount;
            const off = p.kind === 'percent' ? Math.round((base * Math.min(100, p.value)) / 100) : p.value;
            discount += off;
            promo = { code: p.code, label: p.kind === 'percent' ? `-${p.value}%` : `-€${(p.value / 100).toFixed(2).replace('.', ',')}` };
        }
    }
    if (lines.length) discount = Math.min(discount, Math.max(0, subtotalCents - STRIPE_MIN));
    else discount = 0;
    return { lines, subtotalCents, discountCents: discount, totalCents: subtotalCents - discount, offer, promo, promoError, errors };
}
