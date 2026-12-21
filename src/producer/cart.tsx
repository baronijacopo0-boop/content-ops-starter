import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { contactLinks, formatPrice, type Beat } from './data';
import { useCatalog } from './catalog';
import { CartIcon, CloseIcon, InstagramIcon, MailIcon, WhatsappIcon } from './ui';

export type CartItem = { slug: string; license: string };
type Quote = {
    lines: { slug: string; title: string; license: string; licenseName: string; priceCents: number; deliver: string[] }[];
    subtotalCents: number;
    discountCents: number;
    totalCents: number;
    offer: { name: string; percent: number } | null;
    promo: { code: string; label: string } | null;
    promoError: string | null;
    errors: string[];
};

type CartState = {
    items: CartItem[];
    add: (slug: string, license: string) => void;
    remove: (slug: string) => void;
    clear: () => void;
    has: (slug: string) => CartItem | undefined;
    open: boolean;
    setOpen: (v: boolean) => void;
};

const KEY = 'jsf-carrello';
const CartContext = createContext<CartState | null>(null);

// Il carrello vive nel browser (solo beat + licenza): i prezzi li calcola sempre il server
export function CartProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [open, setOpen] = useState(false);
    const loaded = useRef(false);
    useEffect(() => {
        try {
            const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
            if (Array.isArray(raw)) setItems(raw.filter((i) => typeof i?.slug === 'string' && typeof i?.license === 'string').slice(0, 30));
        } catch {
            /* storage non disponibile */
        }
        loaded.current = true;
    }, []);
    useEffect(() => {
        if (!loaded.current) return;
        try {
            localStorage.setItem(KEY, JSON.stringify(items));
        } catch {
            /* ignora */
        }
    }, [items]);
    const add = useCallback((slug: string, license: string) => setItems((prev) => [...prev.filter((i) => i.slug !== slug), { slug, license }]), []);
    const remove = useCallback((slug: string) => setItems((prev) => prev.filter((i) => i.slug !== slug)), []);
    const clear = useCallback(() => setItems([]), []);
    const has = useCallback((slug: string) => items.find((i) => i.slug === slug), [items]);
    return <CartContext.Provider value={{ items, add, remove, clear, has, open, setOpen }}>{children}</CartContext.Provider>;
}

export function useCart() {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error('useCart fuori da CartProvider');
    return ctx;
}

const euro = (c: number) => formatPrice(c / 100);

export function CartButton() {
    const { items, setOpen } = useCart();
    return (
        <button onClick={() => setOpen(true)} className="cart-btn" aria-label={`Carrello, ${items.length} beat`}>
            <CartIcon className="h-5 w-5" />
            {items.length > 0 && <span className="cart-count">{items.length}</span>}
        </button>
    );
}

// Pannello di cassa: riepilogo calcolato dal server, codice sconto, email, condizioni, pagamento Stripe
export function Checkout({ compact = false }: { compact?: boolean }) {
    const { items, remove, clear } = useCart();
    const { beats, live } = useCatalog();
    const [quote, setQuote] = useState<Quote | null>(null);
    const [loading, setLoading] = useState(false);
    const [promo, setPromo] = useState('');
    const [promoApplied, setPromoApplied] = useState('');
    const [email, setEmail] = useState('');
    const [accept, setAccept] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [paying, setPaying] = useState(false);

    const key = JSON.stringify(items) + promoApplied;
    useEffect(() => {
        if (!items.length || !live) {
            setQuote(null);
            return;
        }
        const ctrl = new AbortController();
        setLoading(true);
        fetch('/api/cart/quote/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, promo: promoApplied }), signal: ctrl.signal })
            .then((r) => (r.ok ? r.json() : Promise.reject(r)))
            .then((q: Quote) => setQuote(q))
            .catch((e) => e?.name !== 'AbortError' && setError('Non riesco a calcolare il totale, riprova.'))
            .finally(() => setLoading(false));
        return () => ctrl.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, live]);

    const pay = async () => {
        setError(null);
        setPaying(true);
        try {
            const r = await fetch('/api/checkout/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items, promo: promoApplied, email, acceptTerms: accept })
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok || !data.url) throw new Error(data.error || 'Pagamento non avviato, riprova.');
            window.location.href = data.url;
        } catch (e) {
            setError((e as Error).message);
            setPaying(false);
        }
    };

    const contactMsg = `Ciao Jacopo! Vorrei acquistare:\n${items
        .map((i) => {
            const b = beats.find((x) => x.slug === i.slug);
            return `- ${b?.title ?? i.slug} (licenza ${i.license})`;
        })
        .join('\n')}`;
    const links = contactLinks(contactMsg, 'Acquisto beat');

    if (!items.length)
        return (
            <div className="py-10 text-center text-cream/60">
                <p>Il carrello è vuoto.</p>
                <Link href="/#beat" className="btn-neon mt-6 inline-flex">
                    Vai ai beat
                </Link>
            </div>
        );

    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    return (
        <div className="flex flex-col gap-5">
            <ul className="flex flex-col divide-y divide-cream/10 border-y border-cream/10">
                {items.map((it) => {
                    const b = beats.find((x) => x.slug === it.slug);
                    const line = quote?.lines.find((l) => l.slug === it.slug);
                    return (
                        <li key={it.slug} className="flex items-center gap-3 py-3">
                            {b?.artwork ? (
                                <img src={b.artwork} alt="" className="h-12 w-12 shrink-0 object-cover" loading="lazy" />
                            ) : (
                                <span className="grid h-12 w-12 shrink-0 place-items-center bg-neon/15 font-display text-xs font-bold text-neon">JSF</span>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-display font-bold uppercase text-cream">{b?.title ?? it.slug}</p>
                                <p className="text-xs uppercase tracking-wider text-cream/60">Licenza {line?.licenseName ?? it.license}</p>
                            </div>
                            <span className="font-display font-bold text-neon">{line ? euro(line.priceCents) : '—'}</span>
                            <button onClick={() => remove(it.slug)} className="p-2 text-cream/50 hover:text-cream" aria-label={`Togli ${b?.title ?? it.slug}`}>
                                <CloseIcon className="h-4 w-4" />
                            </button>
                        </li>
                    );
                })}
            </ul>

            {quote?.errors.length ? (
                <div className="border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100" role="alert">
                    {quote.errors.map((e) => (
                        <p key={e}>{e}</p>
                    ))}
                </div>
            ) : null}

            {live ? (
                <>
                    <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            setPromoApplied(promo.trim().toUpperCase());
                        }}
                    >
                        <input value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Codice sconto" className="input min-w-0 flex-1 uppercase" aria-label="Codice sconto" />
                        <button className="btn-ghost !px-4 !py-2.5 text-xs" disabled={!promo.trim()}>
                            Applica
                        </button>
                    </form>
                    {quote?.promoError && promoApplied && <p className="-mt-3 text-sm text-red-300">{quote.promoError}</p>}

                    <dl className="flex flex-col gap-1.5 text-sm">
                        <div className="flex justify-between text-cream/70">
                            <dt>Subtotale</dt>
                            <dd>{quote ? euro(quote.subtotalCents) : '…'}</dd>
                        </div>
                        {quote?.offer && (
                            <div className="flex justify-between text-neon">
                                <dt>
                                    {quote.offer.name} (-{quote.offer.percent}%)
                                </dt>
                                <dd>incluso</dd>
                            </div>
                        )}
                        {quote?.promo && (
                            <div className="flex justify-between text-neon">
                                <dt>Codice {quote.promo.code} ({quote.promo.label})</dt>
                                <dd>incluso</dd>
                            </div>
                        )}
                        {quote && quote.discountCents > 0 && (
                            <div className="flex justify-between text-neon">
                                <dt>Sconto totale</dt>
                                <dd>-{euro(quote.discountCents)}</dd>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-cream/10 pt-2 font-display text-lg font-bold text-cream">
                            <dt>Totale</dt>
                            <dd aria-live="polite">{loading ? '…' : quote ? euro(quote.totalCents) : '—'}</dd>
                        </div>
                    </dl>

                    <label className="field">
                        <span>La tua email</span>
                        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="nome@email.it" />
                        <small className="text-xs text-cream/55">Qui ricevi la licenza e i link per scaricare i file.</small>
                    </label>
                    <label className="flex items-start gap-3 text-sm text-cream/75">
                        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-1 h-4 w-4 accent-[#4c8dff]" />
                        <span>
                            Ho letto e accetto le{' '}
                            <a href="/condizioni-licenza/" target="_blank" className="text-neon underline">
                                condizioni di licenza
                            </a>{' '}
                            e la{' '}
                            <a href="/privacy/" target="_blank" className="text-neon underline">
                                privacy policy
                            </a>
                            . Il download è disponibile subito dopo il pagamento.
                        </span>
                    </label>
                    {error && (
                        <p className="text-sm text-red-300" role="alert">
                            {error}
                        </p>
                    )}
                    <button
                        onClick={pay}
                        disabled={!quote || quote.errors.length > 0 || !quote.lines.length || !valid || !accept || paying || loading}
                        className="btn-neon justify-center disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {paying ? 'Ti porto al pagamento…' : `Paga ${quote ? euro(quote.totalCents) : ''} in sicurezza`}
                    </button>
                    <p className="-mt-2 text-center text-xs text-cream/50">Pagamento gestito da Stripe: carta, Apple Pay, Google Pay. I dati della carta non passano da questo sito.</p>
                </>
            ) : (
                <p className="text-sm text-cream/70">Il pagamento online non è ancora attivo: mandami il carrello e ti rispondo con i dettagli.</p>
            )}

            <div className={`border-t border-cream/10 pt-4 ${compact ? '' : ''}`}>
                <p className="mb-3 text-xs text-cream/60">Preferisci scrivermi? Ti mando io il carrello già pronto:</p>
                <div className="grid grid-cols-3 gap-2">
                    <a href={links.whatsapp} target="_blank" rel="noreferrer" className="btn-ghost justify-center !px-2 text-[11px]">
                        <WhatsappIcon className="h-4 w-4" /> WhatsApp
                    </a>
                    <a href={links.instagram} target="_blank" rel="noreferrer" className="btn-ghost justify-center !px-2 text-[11px]">
                        <InstagramIcon className="h-4 w-4" /> Instagram
                    </a>
                    <a href={links.email} className="btn-ghost justify-center !px-2 text-[11px]">
                        <MailIcon className="h-4 w-4" /> Email
                    </a>
                </div>
                <button onClick={clear} className="mt-4 text-xs text-cream/45 underline hover:text-cream">
                    Svuota carrello
                </button>
            </div>
        </div>
    );
}

export function CartDrawer() {
    const { open, setOpen, items } = useCart();
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [open, setOpen]);
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)}>
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="cart-title"
                className="drawer-in flex h-full w-full max-w-md flex-col border-l border-cream/15 bg-ink"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-cream/10 px-5 py-4">
                    <h2 id="cart-title" className="font-display text-xl font-bold uppercase text-cream">
                        Carrello <span className="text-neon">{items.length}</span>
                    </h2>
                    <button onClick={() => setOpen(false)} className="p-2 text-cream/60 hover:text-cream" aria-label="Chiudi carrello">
                        <CloseIcon />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
                    <Checkout compact />
                </div>
            </aside>
        </div>
    );
}

// Pulsante "aggiungi al carrello" per una licenza di un beat
export function useAddToCart() {
    const { add, setOpen } = useCart();
    return useCallback(
        (b: Beat, license: string) => {
            add(b.slug, license);
            setOpen(true);
        },
        [add, setOpen]
    );
}

export const useCartTotalHint = () => {
    const { items } = useCart();
    const { licenses } = useCatalog();
    return useMemo(() => items.reduce((s, i) => s + (licenses.find((l) => l.id === i.license)?.price ?? 0), 0), [items, licenses]);
};
