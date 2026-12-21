import crypto from 'crypto';
import type { GetServerSideProps } from 'next';
import { useEffect } from 'react';
import { useCart } from '../../producer/cart';
import type { Catalog } from '../../producer/data';
import { PageWrap } from '../../producer/page';
import { SeoHead } from '../../producer/seo';

type Props = {
    catalog: Catalog;
    order: {
        id: string;
        status: string;
        email: string;
        createdAt: string;
        totalCents: number;
        discountCents: number;
        items: { title: string; license: string; priceCents: number; downloads: { kind: string; url: string; left: number; expires: string }[] }[];
    } | null;
};

const euro = (c: number) => `€${(c / 100).toFixed(2).replace('.', ',')}`;
const kind: Record<string, string> = { mp3: 'MP3', wav: 'WAV', stems: 'Multitraccia (stems)' };

export default function OrderPage({ order }: Props) {
    const { clear } = useCart();
    const paid = order?.status === 'paid';
    useEffect(() => {
        if (paid) clear();
    }, [paid, clear]);
    if (!order)
        return (
            <PageWrap kicker="Ordine" title="Ordine non trovato" narrow>
                <SeoHead title="Ordine | Jacopo Sei Fuori" description="Ordine" path="/ordine/" noindex />
                <p className="text-cream/70">Il link non è valido. Usa quello ricevuto via email o recupera i tuoi ordini dalla pagina <a className="text-neon underline" href="/ordini/">I miei ordini</a>.</p>
            </PageWrap>
        );
    return (
        <PageWrap kicker={`Ordine ${order.id}`} title={paid ? 'Grazie! Ecco i tuoi file' : order.status === 'pending' ? 'Pagamento in conferma' : 'Ordine non completato'} narrow>
            <SeoHead title="Il tuo ordine | Jacopo Sei Fuori" description="Download dei beat acquistati" path="/ordine/" noindex />
            {order.status === 'pending' && (
                <div className="mb-6 border border-neon/40 bg-neon/10 p-4 text-sm text-cream/85">
                    Stripe sta confermando il pagamento. Ricarica la pagina tra qualche secondo: appena confermato trovi qui i download e ti arriva l’email.
                    <button onClick={() => location.reload()} className="btn-ghost mt-3 !px-4 !py-2 text-xs">
                        Ricarica
                    </button>
                </div>
            )}
            {['failed', 'expired'].includes(order.status) && <p className="mb-6 text-cream/75">Il pagamento non è andato a buon fine e non ti è stato addebitato nulla. Puoi riprovare dal carrello.</p>}
            {order.status === 'refunded' && <p className="mb-6 text-cream/75">Questo ordine è stato rimborsato: i download non sono più attivi.</p>}
            <ul className="flex flex-col gap-4">
                {order.items.map((it, i) => (
                    <li key={i} className="border border-cream/10 bg-[#060c1c] p-4 sm:p-5">
                        <div className="flex items-baseline justify-between gap-3">
                            <p className="font-display text-xl font-bold uppercase text-cream">{it.title}</p>
                            <span className="font-display font-bold text-neon">{euro(it.priceCents)}</span>
                        </div>
                        <p className="text-sm text-cream/60">Licenza {it.license}</p>
                        {paid && (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {it.downloads.map((d) => (
                                    <a key={d.url} href={d.url} className={`btn-neon !px-4 !py-2 text-xs ${d.left <= 0 ? 'pointer-events-none opacity-40' : ''}`} rel="nofollow">
                                        Scarica {kind[d.kind] ?? d.kind}
                                        <span className="font-normal opacity-70">· {d.left} rimasti</span>
                                    </a>
                                ))}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            <dl className="mt-6 flex flex-col gap-1 text-sm">
                {order.discountCents > 0 && (
                    <div className="flex justify-between text-cream/70">
                        <dt>Sconto</dt>
                        <dd>-{euro(order.discountCents)}</dd>
                    </div>
                )}
                <div className="flex justify-between font-display text-lg font-bold">
                    <dt>Totale</dt>
                    <dd>{euro(order.totalCents)}</dd>
                </div>
            </dl>
            {paid && (
                <p className="mt-6 text-sm text-cream/65">
                    Licenza e link ti arrivano anche via email a <strong className="text-cream">{order.email}</strong>. I download scadono il{' '}
                    {order.items[0]?.downloads[0] ? new Date(order.items[0].downloads[0].expires).toLocaleDateString('it-IT') : '—'}. Ricorda il credit <strong>prod. JSF</strong>.
                </p>
            )}
            <p className="mt-6 text-sm text-cream/60">
                Problemi con i file? <a href="/#contatti" className="text-neon underline">Scrivimi</a> indicando il numero d’ordine.
            </p>
        </PageWrap>
    );
}
OrderPage.shell = true;

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, query, res }) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    const { catalogProps } = await import('../../server/props');
    const catalog = await catalogProps();
    const id = String(params?.id || '');
    const token = String(query.t || '');
    const none = { props: { catalog, order: null } };
    if (!/^[A-Z0-9-]{8,30}$/.test(id) || !/^[a-f0-9]{64}$/.test(token)) return none;
    try {
        const { getOrderWithItems, markPaid } = await import('../../server/orders');
        let data = await getOrderWithItems(id);
        if (!data) return none;
        const a = Buffer.from(data.order.access_token);
        const b = Buffer.from(token);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return none;
        // Ritorno da Stripe prima del webhook: verifico direttamente la sessione
        if (data.order.status === 'pending' && data.order.stripe_session_id && query.session_id === data.order.stripe_session_id) {
            try {
                const { stripe } = await import('../../server/stripe');
                const s = await stripe().checkout.sessions.retrieve(data.order.stripe_session_id);
                if (s.payment_status === 'paid') {
                    await markPaid(id, typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent?.id ?? null), s.amount_total);
                    data = await getOrderWithItems(id);
                }
            } catch (e) {
                console.error('[ordine] verifica Stripe', e);
            }
        }
        const { order, items, downloads } = data!;
        const { json } = await import('../../server/db');
        return {
            props: {
                catalog,
                order: {
                    id: order.id,
                    status: order.status,
                    email: order.email,
                    createdAt: new Date(order.created_at).toISOString(),
                    totalCents: order.total_cents,
                    discountCents: order.discount_cents,
                    items: items.map((it) => ({
                        title: it.beat_title,
                        license: it.license_name,
                        priceCents: it.price_cents,
                        downloads:
                            order.status === 'paid'
                                ? json<string[]>(it.deliver, []).flatMap((k) => {
                                      const d = downloads.find((x) => x.order_item_id === it.id && x.kind === k);
                                      return d ? [{ kind: k, url: `/api/download/${d.token}/`, left: d.max_count - d.count, expires: new Date(d.expires_at).toISOString() }] : [];
                                  })
                                : []
                    }))
                }
            }
        };
    } catch (e) {
        console.error('[ordine]', e);
        return none;
    }
};
