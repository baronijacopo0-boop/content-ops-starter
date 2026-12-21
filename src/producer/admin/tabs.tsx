import { useEffect, useState, type FormEvent } from 'react';
import { releaseKinds, type License } from '../data';
import { api, Bars, Card, dt, euro, Field, Notice, Toggle, useLoad } from './kit';

type Msg = { ok: boolean; text: string } | null;

export function OverviewTab() {
    const [days, setDays] = useState(30);
    const { data, error } = useLoad<any>(`/api/admin/stats/?days=${days}`);
    if (error) return <p className="text-red-300">{error}</p>;
    if (!data) return <p className="text-cream/60">Carico…</p>;
    const plays = data.playsDaily.reduce((s: number, r: any) => s + Number(r.plays), 0);
    const cfg = data.config;
    return (
        <div className="flex flex-col gap-5">
            {(!cfg.stripe || !cfg.mail || !cfg.storage) && (
                <Card title="Configurazione da completare">
                    <ul className="flex flex-col gap-1 text-sm">
                        <li className={cfg.stripe ? 'text-neon' : 'text-amber-200'}>{cfg.stripe ? '✓' : '✗'} Pagamenti Stripe (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET)</li>
                        <li className={cfg.mail ? 'text-neon' : 'text-amber-200'}>{cfg.mail ? '✓' : '✗'} Email di consegna (SMTP_HOST, SMTP_USER, SMTP_PASS)</li>
                        <li className={cfg.storage ? 'text-neon' : 'text-amber-200'}>{cfg.storage ? '✓' : '✗'} Cartella file (STORAGE_DIR)</li>
                    </ul>
                </Card>
            )}
            <div className="flex gap-2">
                {[7, 30, 90, 365].map((d) => (
                    <button key={d} className={`chip ${days === d ? 'chip--on' : ''}`} onClick={() => setDays(d)}>
                        {d} giorni
                    </button>
                ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
                {[
                    ['Ascolti', plays],
                    ['Ordini pagati (totale)', data.totals.orders],
                    ['Incasso (totale)', euro(data.totals.revenue)],
                    ['Clienti', data.totals.customers]
                ].map(([k, v]) => (
                    <div key={k as string} className="border border-cream/10 bg-[#070e20] p-4">
                        <p className="stat-label">{k}</p>
                        <p className="stat-value">{v}</p>
                    </div>
                ))}
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
                <Card title={`Ascolti per beat (${days} gg)`}>
                    <Bars rows={data.playsByBeat.filter((r: any) => r.recent > 0)} label="title" value="recent" />
                </Card>
                <Card title="Ascolti per giorno">
                    <Bars rows={data.playsDaily.map((r: any) => ({ ...r, day: new Date(r.day).toLocaleDateString('it-IT') }))} label="day" value="plays" />
                </Card>
                <Card title="Vendite per licenza">
                    <Bars rows={data.byLicense} label="license" value="sold" />
                </Card>
                <Card title="Beat più venduti">
                    <Bars rows={data.topBeats} label="title" value="sold" />
                </Card>
                <Card title={`Incasso per giorno (${days} gg)`}>
                    <Bars rows={data.salesDaily.map((r: any) => ({ ...r, day: new Date(r.day).toLocaleDateString('it-IT') }))} label="day" value="revenue" format={euro} />
                </Card>
            </div>
        </div>
    );
}

function LicenseEditor({ l, onSaved }: { l: License & { active?: boolean; sort?: number }; onSaved: () => void }) {
    const [v, setV] = useState({ ...l, perksText: l.perks.join('\n'), priceText: l.price === null ? '' : String(l.price) });
    const [msg, setMsg] = useState<Msg>(null);
    const save = async (e: FormEvent) => {
        e.preventDefault();
        try {
            await api('/api/admin/licenses/', {
                method: 'PUT',
                json: { ...v, price: v.priceText === '' ? null : Number(v.priceText.replace(',', '.')), perks: v.perksText.split('\n'), files: v.files }
            });
            setMsg({ ok: true, text: 'Salvata.' });
            onSaved();
        } catch (err) {
            setMsg({ ok: false, text: (err as Error).message });
        }
    };
    const kinds: [string, string][] = [
        ['mp3', 'MP3'],
        ['wav', 'WAV'],
        ['stems', 'Stems']
    ];
    return (
        <form onSubmit={save} className="grid gap-3 border border-cream/10 p-4 sm:grid-cols-2">
            <Field label="Nome">
                <input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
            </Field>
            <Field label="Prezzo €" hint="Vuoto = su richiesta (non acquistabile online)">
                <input className="input" inputMode="decimal" value={v.priceText} onChange={(e) => setV({ ...v, priceText: e.target.value })} />
            </Field>
            <Field label="Descrizione file" wide>
                <input className="input" value={v.files} onChange={(e) => setV({ ...v, files: e.target.value })} />
            </Field>
            <div className="flex flex-col gap-2">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-cream/60">File consegnati</span>
                <div className="flex gap-4">
                    {kinds.map(([k, label]) => (
                        <Toggle
                            key={k}
                            label={label}
                            checked={Boolean(v.deliver?.includes(k))}
                            onChange={(on) => setV({ ...v, deliver: on ? [...(v.deliver ?? []), k] : (v.deliver ?? []).filter((x) => x !== k) })}
                        />
                    ))}
                </div>
            </div>
            <div className="flex flex-col justify-end gap-2">
                <Toggle label="Con tag del producer" checked={Boolean(v.tagged)} onChange={(t) => setV({ ...v, tagged: t })} />
                <Toggle label="Consigliata (evidenziata)" checked={Boolean(v.highlight)} onChange={(t) => setV({ ...v, highlight: t })} />
                <Toggle label="Attiva" checked={v.active !== false} onChange={(t) => setV({ ...v, active: t })} />
            </div>
            <Field label="Diritti concessi (uno per riga)" wide>
                <textarea className="input min-h-[110px]" value={v.perksText} onChange={(e) => setV({ ...v, perksText: e.target.value })} />
            </Field>
            <Field label="Condizioni aggiuntive" hint="Testo inviato nell’email di licenza e mostrato in /condizioni-licenza/" wide>
                <textarea className="input min-h-[90px]" value={v.terms ?? ''} onChange={(e) => setV({ ...v, terms: e.target.value })} />
            </Field>
            <div className="flex items-center gap-3 sm:col-span-2">
                <button className="btn-neon !py-2 text-xs">Salva {v.name}</button>
                <Notice msg={msg} />
            </div>
        </form>
    );
}

export function LicensesTab() {
    const { data, error, reload } = useLoad<(License & { active?: boolean })[]>('/api/admin/licenses/');
    return (
        <Card title="Licenze e prezzi">
            <p className="mb-4 text-sm text-cream/60">Le modifiche valgono per i nuovi acquisti: chi ha già comprato mantiene le condizioni del suo ordine.</p>
            {error && <p className="text-red-300">{error}</p>}
            <div className="flex flex-col gap-4">{data?.map((l) => <LicenseEditor key={l.id} l={l} onSaved={reload} />)}</div>
        </Card>
    );
}

export function PromoTab() {
    const { data, error, reload } = useLoad<{ codes: any[]; offers: any[] }>('/api/admin/promo/');
    const [code, setCode] = useState({ code: '', kind: 'percent', value: '10', max_uses: '', expires_at: '', min_items: '1', active: true });
    const [offer, setOffer] = useState({ name: '', min_items: '3', percent: '20', active: true });
    const [msg, setMsg] = useState<Msg>(null);
    const run = async (p: Promise<unknown>, ok: string) => {
        try {
            await p;
            setMsg({ ok: true, text: ok });
            reload();
        } catch (e) {
            setMsg({ ok: false, text: (e as Error).message });
        }
    };
    return (
        <div className="flex flex-col gap-5">
            <Notice msg={msg} />
            <Card title="Offerte e bundle automatici">
                <p className="mb-3 text-sm text-cream/60">Si applicano da sole nel carrello quando si raggiunge il numero di beat (es. “3 beat = -20%”). Vale la migliore attiva.</p>
                <form
                    className="mb-4 grid gap-3 sm:grid-cols-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        run(api('/api/admin/promo/', { method: 'POST', json: { type: 'offer', ...offer } }), 'Offerta salvata.');
                    }}
                >
                    <Field label="Nome">
                        <input className="input" required value={offer.name} onChange={(e) => setOffer({ ...offer, name: e.target.value })} placeholder="Bundle 3 beat" />
                    </Field>
                    <Field label="Da quanti beat">
                        <input className="input" type="number" min={2} value={offer.min_items} onChange={(e) => setOffer({ ...offer, min_items: e.target.value })} />
                    </Field>
                    <Field label="Sconto %">
                        <input className="input" type="number" min={1} max={90} value={offer.percent} onChange={(e) => setOffer({ ...offer, percent: e.target.value })} />
                    </Field>
                    <div className="flex items-end">
                        <button className="btn-neon !py-2.5 text-xs">Aggiungi offerta</button>
                    </div>
                </form>
                <table className="admin-table">
                    <tbody>
                        {data?.offers.map((o) => (
                            <tr key={o.id}>
                                <td>{o.name}</td>
                                <td>da {o.min_items} beat</td>
                                <td>-{o.percent}%</td>
                                <td>
                                    <Toggle label="Attiva" checked={Boolean(o.active)} onChange={(a) => run(api('/api/admin/promo/', { method: 'POST', json: { type: 'offer', ...o, active: a } }), 'Aggiornata.')} />
                                </td>
                                <td className="text-right">
                                    <button className="chip !px-3" onClick={() => run(api(`/api/admin/promo/?offer=${o.id}`, { method: 'DELETE' }), 'Eliminata.')}>
                                        Elimina
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>
            <Card title="Codici sconto">
                <form
                    className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6"
                    onSubmit={(e) => {
                        e.preventDefault();
                        run(api('/api/admin/promo/', { method: 'POST', json: code }), 'Codice salvato.');
                    }}
                >
                    <Field label="Codice">
                        <input className="input uppercase" required value={code.code} onChange={(e) => setCode({ ...code, code: e.target.value.toUpperCase() })} />
                    </Field>
                    <Field label="Tipo">
                        <select className="input" value={code.kind} onChange={(e) => setCode({ ...code, kind: e.target.value })}>
                            <option value="percent">Percentuale</option>
                            <option value="fixed">Importo fisso €</option>
                        </select>
                    </Field>
                    <Field label={code.kind === 'percent' ? 'Sconto %' : 'Sconto €'}>
                        <input className="input" inputMode="decimal" required value={code.value} onChange={(e) => setCode({ ...code, value: e.target.value })} />
                    </Field>
                    <Field label="Usi massimi" hint="Vuoto = illimitati">
                        <input className="input" type="number" min={1} value={code.max_uses} onChange={(e) => setCode({ ...code, max_uses: e.target.value })} />
                    </Field>
                    <Field label="Scade il">
                        <input className="input" type="date" value={code.expires_at} onChange={(e) => setCode({ ...code, expires_at: e.target.value })} />
                    </Field>
                    <Field label="Minimo beat">
                        <input className="input" type="number" min={1} value={code.min_items} onChange={(e) => setCode({ ...code, min_items: e.target.value })} />
                    </Field>
                    <div className="sm:col-span-3 lg:col-span-6">
                        <button className="btn-neon !py-2.5 text-xs">Salva codice</button>
                    </div>
                </form>
                {error && <p className="text-red-300">{error}</p>}
                <div className="overflow-x-auto">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Codice</th>
                                <th>Sconto</th>
                                <th>Usi</th>
                                <th>Scadenza</th>
                                <th>Min. beat</th>
                                <th>Attivo</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {data?.codes.map((c) => (
                                <tr key={c.code}>
                                    <td className="font-bold text-cream">{c.code}</td>
                                    <td>{c.kind === 'percent' ? `-${c.value}%` : `-${euro(c.value)}`}</td>
                                    <td>
                                        {c.uses}
                                        {c.max_uses ? ` / ${c.max_uses}` : ''}
                                    </td>
                                    <td>{c.expires_at ? new Date(c.expires_at).toLocaleDateString('it-IT') : '—'}</td>
                                    <td>{c.min_items}</td>
                                    <td>
                                        <Toggle
                                            label=""
                                            checked={Boolean(c.active)}
                                            onChange={(a) =>
                                                run(
                                                    api('/api/admin/promo/', {
                                                        method: 'POST',
                                                        json: { ...c, value: c.kind === 'fixed' ? c.value / 100 : c.value, expires_at: c.expires_at ? String(c.expires_at).slice(0, 10) : '', active: a }
                                                    }),
                                                    'Aggiornato.'
                                                )
                                            }
                                        />
                                    </td>
                                    <td className="text-right">
                                        <button className="chip !px-3" onClick={() => run(api(`/api/admin/promo/?code=${encodeURIComponent(c.code)}`, { method: 'DELETE' }), 'Eliminato.')}>
                                            Elimina
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

const statusIt: Record<string, string> = { paid: 'Pagato', pending: 'In attesa', failed: 'Fallito', expired: 'Scaduto', refunded: 'Rimborsato' };

export function OrdersTab() {
    const [status, setStatus] = useState('paid');
    const [q, setQ] = useState('');
    const [query, setQuery] = useState('');
    const { data, error, reload } = useLoad<any>(`/api/admin/orders/?status=${status}&q=${encodeURIComponent(query)}`);
    const [msg, setMsg] = useState<Msg>(null);
    const act = async (action: string, id: string, ok: string) => {
        try {
            await api('/api/admin/orders/', { method: 'POST', json: { action, id } });
            setMsg({ ok: true, text: ok });
            reload();
        } catch (e) {
            setMsg({ ok: false, text: (e as Error).message });
        }
    };
    return (
        <div className="flex flex-col gap-5">
            <Card
                title="Ordini"
                actions={
                    <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            setQuery(q);
                        }}
                    >
                        <select className="input !py-2" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Stato">
                            <option value="">Tutti</option>
                            {Object.entries(statusIt).map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v}
                                </option>
                            ))}
                        </select>
                        <input className="input !py-2" placeholder="Email o n° ordine" value={q} onChange={(e) => setQ(e.target.value)} />
                        <button className="btn-ghost !py-2 text-xs">Cerca</button>
                    </form>
                }
            >
                <Notice msg={msg} />
                {data && !data.mail && <p className="mb-3 text-sm text-amber-200">SMTP non configurato: le email di licenza non partono, i clienti scaricano dalla pagina dell’ordine.</p>}
                {error && <p className="text-red-300">{error}</p>}
                {data?.orders.length === 0 && <p className="text-sm text-cream/55">Nessun ordine.</p>}
                <ul className="flex flex-col gap-3">
                    {data?.orders.map((o: any) => (
                        <li key={o.id} className="border border-cream/10 p-3 text-sm">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p>
                                    <strong className="text-cream">{o.id}</strong> · {o.email} · {dt(o.paidAt || o.createdAt)}
                                </p>
                                <p>
                                    <span className={o.status === 'paid' ? 'text-neon' : 'text-cream/60'}>{statusIt[o.status] ?? o.status}</span> ·{' '}
                                    <strong className="text-cream">{euro(o.total)}</strong>
                                </p>
                            </div>
                            <p className="mt-1 text-cream/65">
                                {o.items.map((i: any) => `${i.title} (${i.license}, ${euro(i.price)})`).join(' · ')}
                                {o.promo && ` · codice ${o.promo}`}
                                {o.offer && ` · ${o.offer}`}
                                {o.discount ? ` · sconto ${euro(o.discount)}` : ''}
                            </p>
                            {o.status === 'paid' && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <span className={`text-xs ${o.emailSent ? 'text-neon' : 'text-amber-200'}`}>{o.emailSent ? 'Email inviata' : 'Email non inviata'}</span>
                                    <button className="chip !px-3" onClick={() => act('resend', o.id, 'Email inviata di nuovo.')}>
                                        Reinvia email
                                    </button>
                                    <button className="chip !px-3" onClick={() => act('renew', o.id, 'Download riattivati per 30 giorni.')}>
                                        Riattiva download
                                    </button>
                                    <a className="chip !px-3" href={o.url} target="_blank" rel="noreferrer">
                                        Pagina ordine
                                    </a>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </Card>
            <Card title="Clienti">
                <div className="overflow-x-auto">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Email</th>
                                <th>Ordini</th>
                                <th>Speso</th>
                                <th>Ultimo acquisto</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data?.customers.map((c: any) => (
                                <tr key={c.email}>
                                    <td>
                                        <a className="text-neon" href={`mailto:${c.email}`}>
                                            {c.email}
                                        </a>
                                    </td>
                                    <td>{c.orders}</td>
                                    <td>{euro(c.spent)}</td>
                                    <td>{dt(c.last)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

const linkKeys = ['spotify', 'apple', 'youtube', 'amazon', 'deezer', 'soundcloud', 'tidal', 'instagram'];

function ReleaseForm({ r, onDone }: { r: any | null; onDone: () => void }) {
    const [v, setV] = useState<any>(
        r
            ? { ...r, tracklistText: r.tracklist.map((t: any) => [t.title, t.feat, t.duration].filter(Boolean).join(' | ')).join('\n') }
            : { slug: '', title: '', kind: 'single', artists: '', description: '', release_date: '', tracklistText: '', credits: '', links: {}, video_url: '', published: false, sort: 0 }
    );
    const [cover, setCover] = useState<File | null>(null);
    const [removeCover, setRemoveCover] = useState(false);
    const [msg, setMsg] = useState<Msg>(null);
    const save = async (e: FormEvent) => {
        e.preventDefault();
        const fd = new FormData();
        if (r) fd.append('originalSlug', r.slug);
        const f: Record<string, string> = {
            slug: v.slug,
            title: v.title,
            kind: v.kind,
            artists: v.artists ?? '',
            description: v.description ?? '',
            release_date: v.release_date ?? '',
            tracklist: v.tracklistText,
            credits: v.credits ?? '',
            video_url: v.video_url ?? '',
            published: v.published ? '1' : '0',
            sort: String(v.sort ?? 0),
            remove_cover: removeCover ? '1' : '0'
        };
        Object.entries(f).forEach(([k, x]) => fd.append(k, x));
        linkKeys.forEach((k) => fd.append(`link_${k}`, v.links?.[k] ?? ''));
        if (cover) fd.append('cover', cover);
        try {
            const res = await fetch('/api/admin/releases/', { method: 'POST', body: fd });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            onDone();
        } catch (err) {
            setMsg({ ok: false, text: (err as Error).message });
        }
    };
    return (
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Titolo">
                <input className="input" required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
            </Field>
            <Field label="Slug">
                <input className="input" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value.toLowerCase() })} />
            </Field>
            <Field label="Tipo">
                <select className="input" value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })}>
                    {Object.entries(releaseKinds).map(([k, label]) => (
                        <option key={k} value={k}>
                            {label}
                        </option>
                    ))}
                </select>
            </Field>
            <Field label="Artisti" hint="Es. Jacopo Sei Fuori, Limoh">
                <input className="input" value={v.artists} onChange={(e) => setV({ ...v, artists: e.target.value })} />
            </Field>
            <Field label="Data di uscita" hint="Lascia vuoto se non è ancora fissata">
                <input className="input" type="date" value={v.release_date} onChange={(e) => setV({ ...v, release_date: e.target.value })} />
            </Field>
            <Field label="Ordine">
                <input className="input" type="number" value={v.sort} onChange={(e) => setV({ ...v, sort: e.target.value })} />
            </Field>
            <Field label="Descrizione" wide>
                <textarea className="input min-h-[90px]" value={v.description ?? ''} onChange={(e) => setV({ ...v, description: e.target.value })} />
            </Field>
            <Field label="Tracklist" hint="Una traccia per riga: Titolo | feat | durata" wide>
                <textarea className="input min-h-[110px] font-mono text-xs" value={v.tracklistText} onChange={(e) => setV({ ...v, tracklistText: e.target.value })} />
            </Field>
            <Field label="Crediti" wide>
                <textarea className="input min-h-[80px]" value={v.credits ?? ''} onChange={(e) => setV({ ...v, credits: e.target.value })} />
            </Field>
            {linkKeys.map((k) => (
                <Field key={k} label={`Link ${k}`}>
                    <input className="input" type="url" placeholder="https://" value={v.links?.[k] ?? ''} onChange={(e) => setV({ ...v, links: { ...v.links, [k]: e.target.value } })} />
                </Field>
            ))}
            <Field label="Videoclip (YouTube)">
                <input className="input" type="url" value={v.video_url ?? ''} onChange={(e) => setV({ ...v, video_url: e.target.value })} />
            </Field>
            <div className="flex flex-col gap-1">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-cream/60">Copertina</span>
                {v.cover_url && !removeCover && <img src={v.cover_url} alt="" className="h-20 w-20 object-cover" />}
                <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setCover(e.target.files?.[0] ?? null)} className="text-xs" />
                {v.cover_url && <Toggle label="Rimuovi copertina" checked={removeCover} onChange={setRemoveCover} />}
            </div>
            <div className="flex flex-col gap-3 sm:col-span-2">
                <Toggle label="Pubblicata sul sito" checked={Boolean(v.published)} onChange={(p) => setV({ ...v, published: p })} />
                <Notice msg={msg} />
                <div className="flex gap-3">
                    <button className="btn-neon">Salva</button>
                    <button type="button" className="btn-ghost" onClick={onDone}>
                        Chiudi
                    </button>
                </div>
            </div>
        </form>
    );
}

export function ReleasesTab() {
    const { data, error, reload } = useLoad<any[]>('/api/admin/releases/');
    const [editing, setEditing] = useState<any | 'new' | null>(null);
    if (editing)
        return (
            <Card title={editing === 'new' ? 'Nuova uscita' : `Modifica · ${editing.title}`}>
                <ReleaseForm
                    r={editing === 'new' ? null : editing}
                    onDone={() => {
                        setEditing(null);
                        reload();
                    }}
                />
            </Card>
        );
    return (
        <Card
            title="Discografia e release"
            actions={
                <button className="btn-neon !py-2 text-xs" onClick={() => setEditing('new')}>
                    + Nuova uscita
                </button>
            }
        >
            <p className="mb-4 text-sm text-cream/60">Sul sito compaiono solo le uscite pubblicate. Le bozze già create vanno completate con copertina, data, tracklist, crediti e link.</p>
            {error && <p className="text-red-300">{error}</p>}
            <ul className="flex flex-col gap-2">
                {data?.map((r) => (
                    <li key={r.slug} className="flex flex-wrap items-center gap-3 border border-cream/10 p-3">
                        {r.cover_url ? <img src={r.cover_url} alt="" className="h-12 w-12 object-cover" /> : <span className="h-12 w-12 bg-neon/15" />}
                        <div className="min-w-0 flex-1">
                            <p className="font-bold text-cream">{r.title}</p>
                            <p className="text-xs text-cream/55">
                                {releaseKinds[r.kind as keyof typeof releaseKinds]} · {r.release_date || 'data da definire'} · {r.published ? <span className="text-neon">Pubblicata</span> : 'Bozza'}
                            </p>
                        </div>
                        <button className="chip !px-3" onClick={() => setEditing(r)}>
                            Modifica
                        </button>
                        <button
                            className="chip !px-3"
                            onClick={async () => {
                                if (confirm(`Eliminare "${r.title}"?`)) {
                                    await api(`/api/admin/releases/?slug=${encodeURIComponent(r.slug)}`, { method: 'DELETE' });
                                    reload();
                                }
                            }}
                        >
                            Elimina
                        </button>
                    </li>
                ))}
            </ul>
        </Card>
    );
}

function ImageField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const upload = async (file?: File) => {
        if (!file) return;
        setBusy(true);
        setErr('');
        try {
            const fd = new FormData();
            fd.append('image', file);
            const r = await api<{ url: string }>('/api/admin/media/', { method: 'POST', body: fd });
            onChange(r.url);
        } catch (e) {
            setErr((e as Error).message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <Field label={label} hint={hint}>
            <div className="flex items-center gap-3">
                {value ? <img src={value} alt="" className="h-16 w-24 border border-cream/15 object-cover" /> : <span className="grid h-16 w-24 place-items-center border border-dashed border-cream/20 text-[10px] text-cream/40">Nessuna</span>}
                <div className="flex flex-col gap-1.5">
                    <label className="chip cursor-pointer !py-1.5 text-xs">
                        {busy ? 'Carico…' : value ? 'Sostituisci' : 'Carica immagine'}
                        <input type="file" accept=".jpg,.jpeg,.png,.webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} disabled={busy} />
                    </label>
                    {value && (
                        <button type="button" className="text-left text-[11px] text-cream/50 hover:text-red-300" onClick={() => onChange('')}>
                            Rimuovi
                        </button>
                    )}
                </div>
            </div>
            {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
            <p className="mt-1 text-[11px] text-cream/40">Ricordati di premere “Salva homepage”.</p>
        </Field>
    );
}

export function ContentTab() {
    const { data, error } = useLoad<any>('/api/admin/settings/');
    const [home, setHome] = useState<any>(null);
    const [legal, setLegal] = useState<any>(null);
    const [msg, setMsg] = useState<Msg>(null);
    useEffect(() => {
        if (data) {
            setHome(data.home);
            setLegal(data.legal);
        }
    }, [data]);
    const save = async (key: string, value: unknown) => {
        try {
            await api('/api/admin/settings/', { method: 'PUT', json: { key, value } });
            setMsg({ ok: true, text: 'Salvato: è già online.' });
        } catch (e) {
            setMsg({ ok: false, text: (e as Error).message });
        }
    };
    if (error) return <p className="text-red-300">{error}</p>;
    if (!home || !legal) return <p className="text-cream/60">Carico…</p>;
    const homeFields: [string, string, boolean?][] = [
        ['heroKicker', 'Sopra il titolo (hero)'],
        ['heroText', 'Testo sotto “Premi play. Sei fuori.”', true],
        ['philosophy', 'Filosofia / frase manifesto'],
        ['movement', 'Nome del movimento'],
        ['aboutTitle', 'Titolo “Chi sono”'],
        ['aboutText', 'Storia (Chi sono) – paragrafi separati da una riga vuota', true]
    ];
    return (
        <div className="flex flex-col gap-5">
            <Notice msg={msg} />
            <Card title="Homepage">
                <form
                    className="grid gap-4 sm:grid-cols-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save('home', home);
                    }}
                >
                    <ImageField label="Foto di sfondo della hero" hint="Orizzontale, almeno 1920 px: Cantù, il lago, luoghi industriali." value={home.heroImage} onChange={(v) => setHome({ ...home, heroImage: v })} />
                    <ImageField label="Tua foto in “Chi sono”" hint="Quadrata o verticale." value={home.aboutImage} onChange={(v) => setHome({ ...home, aboutImage: v })} />
                    {homeFields.map(([k, label, long]) => (
                        <Field key={k} label={label} wide={long}>
                            {long ? (
                                <textarea className="input min-h-[120px]" value={home[k]} onChange={(e) => setHome({ ...home, [k]: e.target.value })} />
                            ) : (
                                <input className="input" value={home[k]} onChange={(e) => setHome({ ...home, [k]: e.target.value })} />
                            )}
                        </Field>
                    ))}
                    <div>
                        <button className="btn-neon !py-2.5 text-xs">Salva homepage</button>
                    </div>
                </form>
            </Card>
            <Card title="Dati legali (privacy, cookie, condizioni)">
                <form
                    className="grid gap-4 sm:grid-cols-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save('legal', legal);
                    }}
                >
                    <Field label="Titolare (nome o ragione sociale)">
                        <input className="input" value={legal.owner} onChange={(e) => setLegal({ ...legal, owner: e.target.value })} />
                    </Field>
                    <Field label="P.IVA / Codice fiscale">
                        <input className="input" value={legal.vatId} onChange={(e) => setLegal({ ...legal, vatId: e.target.value })} />
                    </Field>
                    <Field label="Indirizzo">
                        <input className="input" value={legal.address} onChange={(e) => setLegal({ ...legal, address: e.target.value })} />
                    </Field>
                    <Field label="Email per la privacy">
                        <input className="input" type="email" value={legal.email} onChange={(e) => setLegal({ ...legal, email: e.target.value })} />
                    </Field>
                    <div className="sm:col-span-2">
                        <Toggle label="Ho verificato i testi: togli l’avviso “in fase di approvazione”" checked={legal.approved} onChange={(a) => setLegal({ ...legal, approved: a })} />
                    </div>
                    <div>
                        <button className="btn-neon !py-2.5 text-xs">Salva dati legali</button>
                    </div>
                </form>
            </Card>
        </div>
    );
}
