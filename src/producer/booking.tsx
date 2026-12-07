import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { contactLinks, formatPrice, studio, type StudioService } from './data';
import { SectionTitle } from './sections';
import { CloseIcon, MailIcon, WhatsappIcon } from './ui';

const weekday = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const month = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const longDate = (d: Date) => d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

// Prossimi giorni prenotabili (calcolati nel browser per avere la data di oggi)
function useDays() {
    const [days, setDays] = useState<Date[]>([]);
    useEffect(() => {
        const out: Date[] = [];
        const d = new Date();
        d.setHours(12, 0, 0, 0);
        for (let i = 1; out.length < studio.daysAhead && i < 60; i++) {
            const day = new Date(d.getTime() + i * 86400000);
            if (!studio.closedWeekdays.includes(day.getDay())) out.push(day);
        }
        setDays(out);
    }, []);
    return days;
}

const deadlines = ['Nessuna fretta', 'Entro 1 settimana', 'Entro 2 settimane', 'Urgente: ne parliamo'];

export function Booking() {
    const days = useDays();
    const [service, setService] = useState<StudioService['id']>('rec');
    const [day, setDay] = useState<number | null>(null);
    const [slot, setSlot] = useState<string | null>(null);
    const [pkg, setPkg] = useState(0);
    const [addMix, setAddMix] = useState(false);
    const [songs, setSongs] = useState(1);
    const [deadline, setDeadline] = useState(deadlines[0]);
    const [form, setForm] = useState({ name: '', artist: '', link: '', notes: '' });
    const [error, setError] = useState('');
    const formRef = useRef<HTMLFormElement>(null);

    const current = studio.services.find((s) => s.id === service)!;
    const isRec = service === 'rec';
    const date = day !== null ? days[day] : null;
    const p = studio.recPackages[pkg];
    const total = isRec ? p.price + (addMix ? studio.recAddMixMaster * songs : 0) : (service === 'mix' ? studio.mixPrice : studio.mixMasterPrice) * songs;

    const lines = isRec
        ? [
              `Vorrei prenotare una session di rec.`,
              `Giorno: ${date ? longDate(date) : 'da definire'}${slot ? `, ore ${slot}` : ''}`,
              `Durata: ${p.label ? `${p.label} (${p.hours} ore)` : `${p.hours} ore`}`,
              addMix ? `+ Mix & Master di ${songs} ${songs === 1 ? 'brano' : 'brani'}` : ''
          ]
        : [`Vorrei richiedere: ${current.name}`, `Brani: ${songs}`, `Tempistiche: ${deadline}`, form.link ? `Tracce: ${form.link}` : ''];
    const message = [
        `Ciao Jacopo! Sono ${form.name || '…'}${form.artist ? ` (${form.artist})` : ''}.`,
        ...lines,
        `Totale indicativo: ${formatPrice(total)}`,
        form.notes ? `\n${form.notes}` : ''
    ]
        .filter(Boolean)
        .join('\n');
    const links = contactLinks(message, `Prenotazione ${current.name} – ${form.name || 'nuovo contatto'}`);

    const validate = () => {
        if (isRec && (!date || !slot)) {
            setError('Scegli giorno e orario della session.');
            document.getElementById('booking-days')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return false;
        }
        if (!formRef.current?.reportValidity()) return false;
        setError('');
        return true;
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (validate()) window.open(links.whatsapp, '_blank', 'noopener');
    };

    return (
        <section id="prenota" className="section">
            <SectionTitle kicker="Studio" title="Prenota la tua session">
                Registri nel mio studio oppure mi mandi le tracce per il mix, anche a distanza da qualsiasi città: scegli cosa ti serve, mandami la richiesta e
                ti confermo la disponibilità in chat.
            </SectionTitle>

            <StudioGallery />

            <div className="reveal mb-8 grid gap-px overflow-hidden border border-cream/10 bg-cream/10 grid-cols-3" role="tablist">
                {studio.services.map((s, i) => (
                    <button
                        key={s.id}
                        role="tab"
                        aria-selected={service === s.id}
                        onClick={() => {
                            setService(s.id);
                            setError('');
                        }}
                        className={`booking-tab ${service === s.id ? 'booking-tab--on' : ''}`}
                    >
                        <span className="font-display text-xs text-neon">0{i + 1}</span>
                        <span className="mt-2 block font-display text-sm font-bold uppercase leading-tight sm:text-xl">{s.name}</span>
                        <span className="mt-1 block text-xs text-cream/50 sm:text-sm">
                            {s.id === 'rec'
                                ? `${formatPrice(studio.recHourly)} l'ora`
                                : `${formatPrice(s.id === 'mix' ? studio.mixPrice : studio.mixMasterPrice)} a brano`}
                        </span>
                        {s.id !== 'rec' && (
                            <span className="mt-2 hidden w-fit border border-neon/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-neon sm:block">
                                Anche a distanza
                            </span>
                        )}
                    </button>
                ))}
            </div>

            <form ref={formRef} onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]" noValidate={false}>
                <div key={service} className="booking-panel flex min-w-0 flex-col gap-8 border border-cream/10 bg-[#070707] p-6 sm:p-8">
                    <div>
                        <p className="text-cream/70">{current.text}</p>
                        <ul className="mt-4 flex flex-wrap gap-2">
                            {current.perks.map((perk) => (
                                <li key={perk} className="tag !text-cream/70">
                                    {perk}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {isRec ? (
                        <>
                            <div className="field" id="booking-days">
                                <span>Giorno</span>
                                <div className="booking-days -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                                    {days.map((d, i) => (
                                        <button
                                            key={d.toDateString()}
                                            type="button"
                                            onClick={() => {
                                                setDay(i);
                                                setError('');
                                            }}
                                            className={`day ${day === i ? 'day--on' : ''}`}
                                            aria-pressed={day === i}
                                            aria-label={longDate(d)}
                                        >
                                            <span className="text-[10px] uppercase tracking-widest opacity-70">{weekday[d.getDay()]}</span>
                                            <span className="font-display text-2xl font-bold leading-none">{d.getDate()}</span>
                                            <span className="text-[10px] uppercase tracking-widest opacity-70">{month[d.getMonth()]}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="field">
                                <span>Orario di inizio</span>
                                <div className="flex flex-wrap gap-2">
                                    {studio.slots.map((s) => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => {
                                                setSlot(s);
                                                setError('');
                                            }}
                                            className={`chip !px-5 !py-2 !text-sm ${slot === s ? 'chip--on' : ''}`}
                                            aria-pressed={slot === s}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="field">
                                <span>Durata</span>
                                <div className="grid grid-cols-3 gap-2">
                                    {studio.recPackages.map((r, i) => (
                                        <button
                                            key={r.hours}
                                            type="button"
                                            onClick={() => setPkg(i)}
                                            className={`license-opt !p-3 sm:!p-4 ${pkg === i ? 'license-opt--on' : ''}`}
                                            aria-pressed={pkg === i}
                                        >
                                            <span className="block font-display text-sm font-bold uppercase text-cream sm:text-lg">
                                                {r.label ?? `${r.hours} ore`}
                                            </span>
                                            <span className="text-sm text-neon">{formatPrice(r.price)}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <label className="flex cursor-pointer items-start gap-3 border border-cream/10 p-4 transition-colors hover:border-cream/30">
                                <input
                                    type="checkbox"
                                    checked={addMix}
                                    onChange={(e) => setAddMix(e.target.checked)}
                                    className="mt-1 h-4 w-4 accent-[#8ef926]"
                                />
                                <span>
                                    <span className="block font-display text-sm font-bold uppercase text-cream">Aggiungi Mix & Master</span>
                                    <span className="text-sm text-cream/50">
                                        Esci dallo studio con il pezzo finito: +{formatPrice(studio.recAddMixMaster)} a brano
                                    </span>
                                </span>
                            </label>
                            {addMix && <Songs value={songs} onChange={setSongs} />}
                        </>
                    ) : (
                        <>
                            <Songs value={songs} onChange={setSongs} />
                            <label className="field">
                                <span>Link alle tracce (opzionale)</span>
                                <input
                                    type="url"
                                    value={form.link}
                                    onChange={(e) => setForm({ ...form, link: e.target.value })}
                                    className="input"
                                    placeholder="WeTransfer, Google Drive, Dropbox…"
                                />
                            </label>
                            <div className="field">
                                <span>Tempistiche</span>
                                <div className="flex flex-wrap gap-2">
                                    {deadlines.map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => setDeadline(d)}
                                            className={`chip ${deadline === d ? 'chip--on' : ''}`}
                                            aria-pressed={deadline === d}
                                        >
                                            {d}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="field">
                            <span>Nome</span>
                            <input
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="input"
                                autoComplete="name"
                            />
                        </label>
                        <label className="field">
                            <span>Nome d'arte</span>
                            <input value={form.artist} onChange={(e) => setForm({ ...form, artist: e.target.value })} className="input" />
                        </label>
                    </div>
                    <label className="field">
                        <span>Note</span>
                        <textarea
                            rows={3}
                            value={form.notes}
                            onChange={(e) => setForm({ ...form, notes: e.target.value })}
                            className="input resize-none"
                            placeholder={
                                isRec ? 'Quanti pezzi vuoi registrare, reference, se porti il tuo beat…' : 'Reference, stile, cosa vuoi che risalti nel mix…'
                            }
                        />
                    </label>
                </div>

                {/* Riepilogo: resta visibile mentre scorri il modulo su desktop */}
                <aside className="booking-summary h-fit border border-neon/50 bg-[#0a1006] p-6 sm:p-8 lg:sticky lg:top-24">
                    <p className="eyebrow mb-4">
                        <span className="h-px w-8 bg-neon" /> Riepilogo
                    </p>
                    <h3 className="font-display text-3xl font-bold uppercase leading-none text-cream">{current.name}</h3>
                    <dl className="mt-6 flex flex-col gap-3 text-sm">
                        {isRec ? (
                            <>
                                <Row label="Giorno" value={date ? longDate(date) : '—'} />
                                <Row label="Orario" value={slot ?? '—'} />
                                <Row label="Durata" value={`${p.label ?? `${p.hours} ore`} · ${formatPrice(p.price)}`} />
                                {addMix && <Row label="Mix & Master" value={`${songs} × ${formatPrice(studio.recAddMixMaster)}`} />}
                            </>
                        ) : (
                            <>
                                <Row label="Brani" value={`${songs} × ${formatPrice(service === 'mix' ? studio.mixPrice : studio.mixMasterPrice)}`} />
                                <Row label="Tempistiche" value={deadline} />
                            </>
                        )}
                    </dl>
                    <div className="mt-6 flex items-end justify-between border-t border-cream/10 pt-6">
                        <span className="stat-label">Totale indicativo</span>
                        <span key={total} className="booking-total font-display text-4xl font-bold text-neon">
                            {formatPrice(total)}
                        </span>
                    </div>
                    {error && (
                        <p className="mt-4 text-sm text-[#ff6b6b]" role="alert">
                            {error}
                        </p>
                    )}
                    <div className="mt-6 flex flex-col gap-3">
                        <button type="submit" className="btn-neon justify-center">
                            <WhatsappIcon className="h-4 w-4" /> Prenota su WhatsApp
                        </button>
                        <a
                            href={links.email}
                            className="btn-ghost justify-center"
                            onClick={(e) => {
                                if (!validate()) e.preventDefault();
                            }}
                        >
                            <MailIcon className="h-4 w-4" /> Prenota via email
                        </a>
                    </div>
                    <p className="mt-4 text-xs text-cream/40">
                        La prenotazione è confermata solo dopo la mia risposta. Prezzi indicativi, li definiamo insieme.
                    </p>
                </aside>
            </form>
        </section>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between gap-4">
            <dt className="text-cream/50">{label}</dt>
            <dd className="text-right font-bold capitalize-first text-cream">{value}</dd>
        </div>
    );
}

function Songs({ value, onChange }: { value: number; onChange: (n: number) => void }) {
    return (
        <div className="field">
            <span>Numero di brani</span>
            <div className="flex w-fit items-center border border-cream/15">
                <button
                    type="button"
                    onClick={() => onChange(Math.max(1, value - 1))}
                    className="h-11 w-11 text-xl text-cream/70 hover:text-neon"
                    aria-label="Un brano in meno"
                >
                    −
                </button>
                <span className="w-12 text-center font-display text-xl font-bold text-cream" aria-live="polite">
                    {value}
                </span>
                <button
                    type="button"
                    onClick={() => onChange(Math.min(20, value + 1))}
                    className="h-11 w-11 text-xl text-cream/70 hover:text-neon"
                    aria-label="Un brano in più"
                >
                    +
                </button>
            </div>
        </div>
    );
}

// Foto dello studio: griglia + apertura a schermo intero
const photos = [
    { src: '/images/studio/postazione.webp', alt: 'Postazione di mix con monitor M-Audio e scheda Focusrite', cls: 'col-span-2 row-span-2 md:col-span-2' },
    { src: '/images/studio/microfono.webp', alt: 'Microfono RØDE nella cabina di registrazione', cls: 'row-span-2 md:order-first' },
    { src: '/images/studio/sala.webp', alt: 'La sala con piano digitale e pannelli fonoassorbenti', cls: '' },
    { src: '/images/studio/monitor.webp', alt: 'Monitor da studio e scheda audio', cls: '' }
];
const gear = ['Microfono RØDE a condensatore', 'Scheda audio Focusrite', 'Monitor M-Audio', 'Piano digitale 88 tasti', 'Sala trattata acusticamente'];

function StudioGallery() {
    const [open, setOpen] = useState<number | null>(null);
    useEffect(() => {
        if (open === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(null);
            if (e.key === 'ArrowRight') setOpen((open + 1) % photos.length);
            if (e.key === 'ArrowLeft') setOpen((open - 1 + photos.length) % photos.length);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);
    return (
        <div className="mb-14">
            <div className="grid auto-rows-[150px] grid-cols-2 gap-2 sm:auto-rows-[200px] md:auto-rows-[230px] md:grid-cols-4">
                {photos.map((p, i) => (
                    <button
                        key={p.src}
                        type="button"
                        onClick={() => setOpen(i)}
                        style={{ transitionDelay: `${i * 80}ms` }}
                        className={`reveal reveal--clip studio-photo ${p.cls}`}
                        aria-label={`Apri foto: ${p.alt}`}
                    >
                        <img src={p.src} alt={p.alt} loading="lazy" decoding="async" className="parallax" data-parallax="0.06" />
                    </button>
                ))}
            </div>
            <ul className="reveal mt-4 flex flex-wrap gap-2">
                {gear.map((g) => (
                    <li key={g} className="border border-neon/30 bg-neon/5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-cream/80">
                        <span className="mr-2 inline-block h-1.5 w-1.5 bg-neon align-middle" />
                        {g}
                    </li>
                ))}
            </ul>
            {open !== null &&
                createPortal(
                <div
                    className="jsf fixed inset-0 z-[60] flex items-center justify-center bg-ink/95 p-4 backdrop-blur"
                    onClick={() => setOpen(null)}
                    role="dialog"
                    aria-modal="true"
                >
                    <img
                        src={photos[open].src}
                        alt={photos[open].alt}
                        className="modal-in max-h-[85vh] max-w-full border border-neon/40 object-contain"
                        onClick={(e) => {
                            e.stopPropagation();
                            setOpen((open + 1) % photos.length);
                        }}
                    />
                    <button type="button" className="absolute right-4 top-4 p-2 text-cream hover:text-neon" aria-label="Chiudi" onClick={() => setOpen(null)}>
                        <CloseIcon className="h-7 w-7" />
                    </button>
                    <p className="absolute inset-x-0 bottom-6 text-center text-sm text-cream/60">{photos[open].alt}</p>
                </div>,
                document.body
                )}
        </div>
    );
}
