import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { formatPrice, formatTime, genres, type Beat } from './data';
import { useCatalog } from './catalog';
import { useBass } from './motion';
import { usePlayer } from './player';
import { SectionTitle } from './sections';
import { BeatCover, CartIcon, EqBars, PauseIcon, PlayIcon, Waveform } from './ui';
import Link from 'next/link';
import { beatPath, byNewest, byPlays, newSlugs, similarBeats, uniq } from './beat-utils';

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const genreInfo: Record<string, string> = {
    Trap: '808 pesanti, hi-hat in rullo e melodie scure.',
    'Hip Hop': 'Groove e batterie piene: spazio alle barre.',
    'Boom Bap': 'Campioni, batterie secche e swing old school.',
    Philly: 'Bounce di Philadelphia: 808 che scivolano, hi-hat serrati e campioni tagliati.'
};

// Fasce di tempo per il filtro BPM
const tempos = [
    { id: 'all', label: 'Tutti i BPM', test: () => true },
    { id: 'slow', label: 'Lenti · <100', test: (b: Beat) => b.bpm < 100 },
    { id: 'mid', label: 'Medi · 100–140', test: (b: Beat) => b.bpm >= 100 && b.bpm <= 140 },
    { id: 'fast', label: 'Veloci · >140', test: (b: Beat) => b.bpm > 140 }
];

// Preferiti salvati nel browser di chi visita (solo comodità, nessun account)
const FAV_KEY = 'jsf-preferiti';
function useFavorites() {
    const [favs, setFavs] = useState<string[]>([]);
    useEffect(() => {
        try {
            setFavs(JSON.parse(localStorage.getItem(FAV_KEY) || '[]'));
        } catch {
            /* storage non disponibile */
        }
    }, []);
    const toggle = (slug: string) =>
        setFavs((prev) => {
            const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
            try {
                localStorage.setItem(FAV_KEY, JSON.stringify(next));
            } catch {
                /* ignora */
            }
            return next;
        });
    return { favs, toggle };
}

const HeartIcon = ({ filled, className = 'h-4 w-4' }: { filled: boolean; className?: string }) => (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path
            d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
            strokeLinejoin="round"
        />
    </svg>
);
const DiceIcon = ({ className = 'h-4 w-4' }: { className?: string }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8" cy="8" r="1.3" fill="currentColor" />
        <circle cx="16" cy="16" r="1.3" fill="currentColor" />
        <circle cx="12" cy="12" r="1.3" fill="currentColor" />
        <circle cx="16" cy="8" r="1.3" fill="currentColor" />
        <circle cx="8" cy="16" r="1.3" fill="currentColor" />
    </svg>
);
const SearchIcon = () => (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-cream/45" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
    </svg>
);
const ShareIcon = ({ className = 'h-4 w-4' }: { className?: string }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M10 14l11-11M21 3h-6M21 3v6M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);
const ChevronIcon = ({ open }: { open: boolean }) => (
    <svg
        viewBox="0 0 24 24"
        className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        aria-hidden="true"
    >
        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

// Bagliore che pulsa sui bassi: montato solo sulla riga del beat in riproduzione
function BassGlow() {
    const ref = useBass<HTMLSpanElement>();
    return <span ref={ref} className="beat-glow" aria-hidden="true" />;
}

// Beat simili dentro i dettagli: un tocco li fa partire
export function Similar({ beat, all, tabIndex = 0 }: { beat: Beat; all: Beat[]; tabIndex?: number }) {
    const { current, playing, toggle } = usePlayer();
    const list = similarBeats(beat, all, 4);
    if (!list.length) return null;
    return (
        <div className="mt-6">
            <p className="stat-label">Beat simili</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {list.map((s) => {
                    const on = current?.slug === s.slug && playing;
                    return (
                        <li key={s.slug} className="flex items-center gap-2 border border-cream/10 p-2">
                            <button onClick={() => toggle(s)} className="relative shrink-0" aria-label={on ? `Pausa ${s.title}` : `Riproduci ${s.title}`} tabIndex={tabIndex}>
                                <BeatCover beat={s} className="h-10 w-10 text-sm" label={false} />
                                <span className="absolute inset-0 grid place-items-center bg-ink/40 text-cream">
                                    {on ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="ml-0.5 h-4 w-4" />}
                                </span>
                            </button>
                            <Link href={beatPath(s.slug)} className="min-w-0" tabIndex={tabIndex}>
                                <span className="block truncate font-display text-sm font-bold uppercase text-cream hover:text-neon">{s.title}</span>
                                <span className="block truncate text-[10px] uppercase tracking-wider text-cream/45">
                                    {s.bpm} BPM · {s.mood || s.tags[0]}
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export function BeatStore({ onBuy }: { onBuy: (b: Beat, license?: string) => void }) {
    const { current, playing, toggle, play, time, duration, seek } = usePlayer();
    const { beats, licenses } = useCatalog();
    const { favs, toggle: toggleFav } = useFavorites();
    const [tag, setTag] = useState('Tutti');
    const [tempo, setTempo] = useState('all');
    const [onlyFavs, setOnlyFavs] = useState(false);
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<'default' | 'new' | 'plays' | 'bpm-asc' | 'bpm-desc'>('default');
    const [mood, setMood] = useState('');
    const [key, setKey] = useState('');
    const [artist, setArtist] = useState('');
    const [more, setMore] = useState(false);
    const moods = useMemo(() => uniq(beats.map((b) => b.mood)), [beats]);
    const keys = useMemo(() => uniq(beats.map((b) => b.key)), [beats]);
    const artistsList = useMemo(() => uniq(beats.flatMap((b) => b.artists ?? [])), [beats]);
    const fresh = useMemo(() => newSlugs(beats), [beats]);
    const hasPlays = beats.some((b) => (b.plays ?? 0) > 0);
    const [open, setOpen] = useState<string | null>(null);
    // I dettagli si creano solo quando apri un beat (pagina più leggera), poi restano per l'animazione
    const [mounted, setMounted] = useState<string[]>([]);
    const openBeat = (slug: string | null) => {
        if (slug) setMounted((m) => (m.includes(slug) ? m : [...m, slug]));
        setOpen(slug);
    };
    const toggleOpen = (slug: string) => openBeat(open === slug ? null : slug);
    const [copied, setCopied] = useState<string | null>(null);
    const [flash, setFlash] = useState<string | null>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const list = useMemo(() => {
        const q = query.trim().toLowerCase();
        const t = tempos.find((x) => x.id === tempo)!;
        const out = beats.filter(
            (b) =>
                (tag === 'Tutti' || b.tags.includes(tag)) &&
                t.test(b) &&
                (!onlyFavs || favs.includes(b.slug)) &&
                (!mood || b.mood === mood) &&
                (!key || b.key === key) &&
                (!artist || (b.artists ?? []).includes(artist)) &&
                (!q || [b.title, b.key, b.mood, String(b.bpm), ...b.tags, ...(b.artists ?? [])].join(' ').toLowerCase().includes(q))
        );
        if (sort === 'new') return byNewest(out);
        if (sort === 'plays') return byPlays(out);
        if (sort === 'bpm-asc') out.sort((a, b) => a.bpm - b.bpm);
        if (sort === 'bpm-desc') out.sort((a, b) => b.bpm - a.bpm);
        return out;
    }, [beats, tag, tempo, onlyFavs, favs, query, sort, mood, key, artist]);

    // Con un filtro di stile attivo mostro anche i beat che lo hanno come stile secondario
    const groups =
        tag === 'Tutti'
            ? genres.map((genre) => ({ genre, items: list.filter((b) => b.tags[0] === genre) })).filter((g) => g.items.length > 0)
            : list.length
              ? [{ genre: tag, items: list }]
              : [];

    const counts = useMemo(() => Object.fromEntries(genres.map((g) => [g, beats.filter((b) => b.tags.includes(g)).length])), [beats]);
    const filtersOn = tag !== 'Tutti' || tempo !== 'all' || onlyFavs || query !== '' || Boolean(mood || key || artist);
    const reset = () => {
        setMood('');
        setKey('');
        setArtist('');
        setTag('Tutti');
        setTempo('all');
        setOnlyFavs(false);
        setQuery('');
    };

    const reveal = (slug: string) => {
        openBeat(slug);
        setFlash(slug);
        window.setTimeout(() => setFlash(null), 1600);
        window.setTimeout(() => document.getElementById(`beat-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    };

    const surprise = () => {
        const pool = (list.length ? list : beats).filter((b) => b.slug !== current?.slug);
        const pick = pool[Math.floor(Math.random() * pool.length)] ?? beats[0];
        play(pick);
        reveal(pick.slug);
    };

    const share = async (b: Beat) => {
        const url = `${location.origin}${beatPath(b.slug)}`;
        try {
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ title: `${b.title} – prod. JSF`, url });
            else await navigator.clipboard.writeText(url);
            setCopied(b.slug);
            window.setTimeout(() => setCopied(null), 1800);
        } catch {
            /* condivisione annullata */
        }
    };

    // Link diretto a un beat (#beat=slug): lo apro ed evidenzio
    useEffect(() => {
        const m = location.hash.match(/^#beat=([\w-]+)/);
        if (m && beats.some((b) => b.slug === m[1])) reveal(m[1]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Bagliore che segue il mouse sulle righe
    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        const row = (e.target as HTMLElement).closest<HTMLElement>('.beat-row');
        if (!row) return;
        const r = row.getBoundingClientRect();
        row.style.setProperty('--mx', `${e.clientX - r.left}px`);
        row.style.setProperty('--my', `${e.clientY - r.top}px`);
    };

    const stop = (e: MouseEvent) => e.stopPropagation();

    return (
        <section id="beat" className="section">
            <SectionTitle kicker="Beat store" title="I beat, stile per stile">
                Scegli uno stile, premi play e apri un beat per vedere tutti i dettagli e le licenze.
            </SectionTitle>

            {/* Scelta dello stile: schede grandi */}
            <div className="genre-tiles -mx-4 mb-6 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0">
                {['Tutti', ...genres].map((g, i) => {
                    const on = tag === g;
                    const live = playing && current && (g === 'Tutti' || current.tags.includes(g));
                    return (
                        <button
                            key={g}
                            onClick={() => setTag(g)}
                            style={{ transitionDelay: `${i * 60}ms` }}
                            className={`reveal reveal--zoom genre-tile ${on ? 'genre-tile--on' : ''}`}
                            aria-pressed={on}
                        >
                            <span className="flex items-center justify-between gap-2">
                                <span className="font-display text-xs font-bold tracking-[0.2em] opacity-70">
                                    {g === 'Tutti' ? beats.length : counts[g]} BEAT
                                </span>
                                <span className={`tile-eq ${live ? 'tile-eq--on' : ''}`} aria-hidden="true">
                                    <i />
                                    <i />
                                    <i />
                                </span>
                            </span>
                            <span className="mt-6 block font-display text-2xl font-bold uppercase leading-none sm:text-3xl">{g}</span>
                        </button>
                    );
                })}
            </div>

            {/* Filtri secondari */}
            <div className="mb-10 flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-4">
                <div className="flex gap-2 lg:shrink-0">
                    <label className="search-box min-w-0 flex-1 lg:w-56 lg:flex-none">
                        <SearchIcon />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Cerca titolo, BPM, key, mood…"
                            className="min-w-0 flex-1 bg-transparent text-base text-cream placeholder-cream/35 outline-none sm:text-sm"
                            aria-label="Cerca beat"
                        />
                    </label>
                    <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="input !px-2 sm:!px-4" aria-label="Ordina">
                        <option value="default">Catalogo</option>
                        <option value="new">Novità</option>
                        {hasPlays && <option value="plays">Più ascoltati</option>}
                        <option value="bpm-asc">BPM ↑</option>
                        <option value="bpm-desc">BPM ↓</option>
                    </select>
                    <button onClick={surprise} className="btn-ghost shrink-0 !px-3 !py-2.5 text-xs sm:!px-4" title="Fai partire un beat a caso" aria-label="Sorprendimi: beat a caso">
                        <DiceIcon /> <span className="hidden sm:inline">Sorprendimi</span>
                    </button>
                </div>
                <div className="chip-row -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                    {tempos.map((t) => (
                        <button key={t.id} onClick={() => setTempo(t.id)} className={`chip shrink-0 whitespace-nowrap ${tempo === t.id ? 'chip--on' : ''}`} aria-pressed={tempo === t.id}>
                            {t.label}
                        </button>
                    ))}
                    <button
                        onClick={() => setOnlyFavs(!onlyFavs)}
                        className={`chip inline-flex shrink-0 items-center gap-2 whitespace-nowrap ${onlyFavs ? 'chip--on' : ''}`}
                        aria-pressed={onlyFavs}
                    >
                        <HeartIcon filled={onlyFavs || favs.length > 0} className="h-3.5 w-3.5" /> Preferiti {favs.length > 0 && `(${favs.length})`}
                    </button>
                    <button
                        onClick={() => setMore(!more)}
                        className={`chip shrink-0 whitespace-nowrap ${more || mood || key || artist ? 'chip--on' : ''}`}
                        aria-expanded={more}
                        aria-controls="filtri-avanzati"
                    >
                        Mood · Key{artistsList.length > 0 && ' · Artisti'} {[mood, key, artist].filter(Boolean).length > 0 && `(${[mood, key, artist].filter(Boolean).length})`}
                    </button>
                </div>
            </div>
            {more && (
                <div id="filtri-avanzati" className="-mt-6 mb-10 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <select value={mood} onChange={(e) => setMood(e.target.value)} className="input !py-2" aria-label="Filtra per mood">
                        <option value="">Tutti i mood</option>
                        {moods.map((m) => (
                            <option key={m}>{m}</option>
                        ))}
                    </select>
                    <select value={key} onChange={(e) => setKey(e.target.value)} className="input !py-2" aria-label="Filtra per tonalità">
                        <option value="">Tutte le tonalità</option>
                        {keys.map((k) => (
                            <option key={k}>{k}</option>
                        ))}
                    </select>
                    {artistsList.length > 0 && (
                        <select value={artist} onChange={(e) => setArtist(e.target.value)} className="input col-span-2 !py-2" aria-label="Filtra per artista di riferimento">
                            <option value="">Tutti gli artisti di riferimento</option>
                            {artistsList.map((a) => (
                                <option key={a}>{a}</option>
                            ))}
                        </select>
                    )}
                    {(mood || key || artist) && (
                        <button
                            onClick={() => {
                                setMood('');
                                setKey('');
                                setArtist('');
                            }}
                            className="chip col-span-2 sm:col-span-1"
                        >
                            Azzera
                        </button>
                    )}
                </div>
            )}

            {list.length === 0 && (
                <div className="flex flex-col items-center gap-4 border border-dashed border-cream/15 py-14 text-center text-cream/50">
                    {onlyFavs && favs.length === 0 ? 'Non hai ancora preferiti: tocca il cuore su un beat per salvarlo qui.' : 'Nessun beat con questi filtri.'}
                    <button onClick={reset} className="chip">
                        Mostra tutti
                    </button>
                </div>
            )}

            <div ref={listRef} onPointerMove={onMove} className="flex flex-col gap-16">
                {groups.map((g) => (
                    <div key={g.genre} id={`stile-${slugify(g.genre)}`} className="scroll-mt-24">
                        <div className="reveal mb-5 flex flex-wrap items-end gap-x-6 gap-y-2 border-b border-cream/10 pb-4">
                            <h3 className="genre-title font-display text-3xl font-bold uppercase leading-none text-cream sm:text-4xl">{g.genre}</h3>
                            <span className="mb-1 font-display text-xs font-bold uppercase tracking-[0.25em] text-neon">{g.items.length} beat</span>
                            <p className="mb-0.5 w-full text-sm text-cream/50 sm:ml-auto sm:w-auto sm:text-right">{genreInfo[g.genre]}</p>
                        </div>
                        <ul className="flex flex-col gap-3">
                            {g.items.map((b, i) => {
                                const isCurrent = current?.slug === b.slug;
                                const isOn = isCurrent && playing;
                                const isOpen = open === b.slug;
                                const isFav = favs.includes(b.slug);
                                const progress = isCurrent ? time / (duration || b.duration) : 0;
                                return (
                                    <li
                                        key={b.slug}
                                        id={`beat-${b.slug}`}
                                        style={{ transitionDelay: `${Math.min(i, 8) * 60}ms` }}
                                        className={`reveal beat-row scroll-mt-28 ${isCurrent ? 'beat-row--on' : ''} ${isOpen ? 'beat-row--open' : ''} ${flash === b.slug ? 'beat-row--flash' : ''}`}
                                    >
                                        {isOn && <BassGlow />}
                                        <div
                                            className="relative flex cursor-pointer items-center gap-3 p-3 pr-3 sm:gap-5 sm:pr-4"
                                            onClick={() => toggleOpen(b.slug)}
                                            role="button"
                                            tabIndex={0}
                                            aria-expanded={isOpen}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && e.target === e.currentTarget) toggleOpen(b.slug);
                                            }}
                                        >
                                            <BeatCover beat={b} className="hidden h-11 w-11 sm:block" label={false} />
                                            <button
                                                onClick={(e) => {
                                                    stop(e);
                                                    toggle(b);
                                                }}
                                                className="play-btn"
                                                aria-label={isOn ? `Pausa ${b.title}` : `Riproduci ${b.title}`}
                                            >
                                                {isOn ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="ml-0.5 h-4 w-4" />}
                                            </button>
                                            <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="truncate font-display text-lg font-bold uppercase text-cream">{b.title}</h3>
                                                    {fresh.has(b.slug) && <span className="badge-new">Nuovo</span>}
                                                    {isCurrent && <EqBars playing={playing} />}
                                                </div>
                                                <p className="text-xs uppercase tracking-wider text-cream/50">
                                                    {b.bpm} BPM · {b.key} · {formatTime(b.duration)}
                                                </p>
                                            </div>
                                            <div className="hidden flex-1 md:block" onClick={stop}>
                                                <Waveform
                                                    peaks={b.peaks}
                                                    progress={progress}
                                                    onSeek={isCurrent ? seek : () => toggle(b)}
                                                    className="h-10"
                                                    active={isCurrent}
                                                />
                                            </div>
                                            <div className="hidden w-44 justify-end gap-1.5 xl:flex">
                                                {b.tags.slice(1).map((t) => (
                                                    <span key={t} className="tag !text-neon/80">
                                                        #{t.toLowerCase()}
                                                    </span>
                                                ))}
                                                <span className="tag">#{b.mood.toLowerCase()}</span>
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    stop(e);
                                                    toggleFav(b.slug);
                                                }}
                                                className={`fav-btn max-sm:!w-8 ${isFav ? 'fav-btn--on' : ''}`}
                                                aria-pressed={isFav}
                                                aria-label={isFav ? `Togli ${b.title} dai preferiti` : `Aggiungi ${b.title} ai preferiti`}
                                            >
                                                <HeartIcon filled={isFav} />
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    stop(e);
                                                    onBuy(b);
                                                }}
                                                className="btn-buy !gap-1 !px-2.5 sm:!gap-2 sm:!px-3"
                                                aria-label={`Acquista ${b.title}, da ${formatPrice(b.priceFrom)}`}
                                            >
                                                <CartIcon className="hidden h-4 w-4 sm:block" />
                                                <span className="text-[13px] sm:text-sm">
                                                    <span className="mr-1 text-[10px] font-normal uppercase tracking-wider text-neon/70 sm:hidden">da</span>
                                                    {formatPrice(b.priceFrom)}
                                                </span>
                                            </button>
                                            <span className="hidden text-cream/40 sm:block">
                                                <ChevronIcon open={isOpen} />
                                            </span>
                                        </div>
                                        {/* onda compatta su telefono e tablet (su desktop è dentro la riga) */}
                                        <div className="-mt-1 px-3 pb-3 md:hidden" onClick={stop}>
                                            <Waveform
                                                peaks={b.peaks}
                                                progress={progress}
                                                onSeek={isCurrent ? seek : () => toggle(b)}
                                                className="h-7"
                                                bars={56}
                                                active={isCurrent}
                                            />
                                        </div>

                                        {/* Dettagli del beat */}
                                        <div className="beat-details" aria-hidden={!isOpen}>
                                            <div className="overflow-hidden">
                                                {mounted.includes(b.slug) && (
                                                    <div className="border-t border-cream/10 p-4 sm:p-6">
                                                        <Waveform
                                                            peaks={b.peaks}
                                                            progress={progress}
                                                            onSeek={(f) => {
                                                                if (isCurrent) seek(f);
                                                                else {
                                                                    play(b);
                                                                    window.setTimeout(() => seek(f), 150);
                                                                }
                                                            }}
                                                            className="h-16 sm:h-20"
                                                            bars={120}
                                                            active={isCurrent}
                                                        />
                                                        <div className="mt-2 flex justify-between text-xs text-cream/40">
                                                            <span>{formatTime(isCurrent ? time : 0)}</span>
                                                            <span>Tocca l&apos;onda per saltare in un punto</span>
                                                            <span>{formatTime(b.duration)}</span>
                                                        </div>

                                                        <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
                                                            {[
                                                                ['BPM', String(b.bpm)],
                                                                ['Tonalità', b.key],
                                                                ['Durata', formatTime(b.duration)],
                                                                ['Mood', b.mood],
                                                                ['Stile', b.tags.join(' · ')]
                                                            ].map(([k, v]) => (
                                                                <div key={k}>
                                                                    <dt className="stat-label">{k}</dt>
                                                                    <dd className="mt-1 font-display text-lg font-bold text-cream">{v}</dd>
                                                                </div>
                                                            ))}
                                                        </dl>

                                                        {(b.description || (b.artists ?? []).length > 0) && (
                                                            <div className="mt-5 flex flex-col gap-2 text-sm text-cream/70">
                                                                {b.description && <p className="whitespace-pre-line">{b.description}</p>}
                                                                {(b.artists ?? []).length > 0 && (
                                                                    <p>
                                                                        <span className="stat-label mr-2">Per chi ascolta</span>
                                                                        {b.artists!.join(', ')}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )}
                                                        <p className="mt-6 stat-label">Scegli la licenza</p>
                                                        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                                                            {licenses.map((l) => (
                                                                <button
                                                                    key={l.id}
                                                                    onClick={() => onBuy(b, l.id)}
                                                                    className={`quick-lic ${l.highlight ? 'quick-lic--hot' : ''}`}
                                                                    tabIndex={isOpen ? 0 : -1}
                                                                >
                                                                    <span className="block font-display text-sm font-bold uppercase text-cream">{l.name}</span>
                                                                    <span className="block font-display text-lg font-bold text-neon">
                                                                        {formatPrice(l.price)}
                                                                    </span>
                                                                    <span className="mt-1 block text-[11px] leading-snug text-cream/45">{l.files}</span>
                                                                </button>
                                                            ))}
                                                        </div>

                                                        <div className="mt-5 flex flex-wrap gap-2">
                                                            <button
                                                                onClick={() => share(b)}
                                                                className="chip inline-flex items-center gap-2"
                                                                tabIndex={isOpen ? 0 : -1}
                                                            >
                                                                <ShareIcon className="h-3.5 w-3.5" /> {copied === b.slug ? 'Link copiato!' : 'Condividi'}
                                                            </button>
                                                            <button
                                                                onClick={() => toggleFav(b.slug)}
                                                                className={`chip inline-flex items-center gap-2 ${isFav ? 'chip--on' : ''}`}
                                                                tabIndex={isOpen ? 0 : -1}
                                                            >
                                                                <HeartIcon filled={isFav} className="h-3.5 w-3.5" />{' '}
                                                                {isFav ? 'Nei preferiti' : 'Salva nei preferiti'}
                                                            </button>
                                                            <Link href={beatPath(b.slug)} className="chip inline-flex items-center gap-2" tabIndex={isOpen ? 0 : -1}>
                                                                Pagina del beat →
                                                            </Link>
                                                        </div>
                                                        <Similar beat={b} all={beats} tabIndex={isOpen ? 0 : -1} />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </div>
            {filtersOn && list.length > 0 && (
                <div className="mt-10 text-center">
                    <button onClick={reset} className="chip">
                        Togli i filtri
                    </button>
                </div>
            )}
        </section>
    );
}
