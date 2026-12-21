import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatPrice, formatTime, releaseKinds, type Beat } from './data';
import { useCatalog } from './catalog';
import { usePlayer } from './player';
import { SectionTitle } from './sections';
import { BeatCover, EqBars, PauseIcon, PlayIcon } from './ui';
import { beatPath, byNewest, byPlays, newSlugs } from './beat-utils';

// Scheda di un beat: copertina, play e link alla pagina dedicata
export function BeatCard({ beat, isNew = false }: { beat: Beat; isNew?: boolean }) {
    const { current, playing, toggle } = usePlayer();
    const isCurrent = current?.slug === beat.slug;
    const isOn = isCurrent && playing;
    return (
        <article className={`pick-card ${isCurrent ? 'pick-card--on' : ''}`}>
            <div className="relative">
                <BeatCover beat={beat} className="aspect-square w-full text-5xl" />
                <button onClick={() => toggle(beat)} className="pick-play" aria-label={isOn ? `Pausa ${beat.title}` : `Riproduci ${beat.title}`}>
                    {isOn ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="ml-0.5 h-5 w-5" />}
                </button>
                <div className="absolute left-3 top-3 flex gap-1.5">
                    {isNew && <span className="badge-new">Nuovo</span>}
                    {isCurrent && (
                        <span className="bg-ink/80 px-1.5 py-1">
                            <EqBars playing={playing} />
                        </span>
                    )}
                </div>
            </div>
            <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
                <Link href={beatPath(beat.slug)} className="truncate font-display text-lg font-bold uppercase text-cream hover:text-neon">
                    {beat.title}
                </Link>
                <p className="text-[11px] uppercase tracking-wider text-cream/50">
                    {beat.bpm} BPM · {beat.key} · {formatTime(beat.duration)}
                </p>
                <p className="text-[11px] uppercase tracking-wider text-neon/80">
                    {beat.tags[0]}
                    {beat.mood && ` · ${beat.mood}`}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <span className="font-display text-sm font-bold text-cream">da {formatPrice(beat.priceFrom)}</span>
                    <Link href={beatPath(beat.slug)} className="text-[11px] uppercase tracking-wider text-cream/55 hover:text-neon">
                        Dettagli →
                    </Link>
                </div>
            </div>
        </article>
    );
}

type Tab = { id: string; label: string; items: Beat[] };

// "Beat in evidenza": in evidenza (scelti dal pannello), novità e più ascoltati (ascolti reali del sito)
export function Highlights() {
    const { beats } = useCatalog();
    const fresh = useMemo(() => newSlugs(beats), [beats]);
    const tabs = useMemo(() => {
        const out: Tab[] = [];
        const featured = beats.filter((b) => b.featured);
        // Prima i beat segnati "In evidenza" nel pannello, poi completo con l'ordine del catalogo
        if (featured.length) out.push({ id: 'featured', label: 'In evidenza', items: [...featured, ...beats.filter((b) => !b.featured)].slice(0, 4) });
        out.push({ id: 'new', label: 'Novità', items: byNewest(beats).slice(0, 4) });
        // Mostro la classifica solo quando ci sono ascolti registrati davvero
        const played = byPlays(beats).filter((b) => (b.plays ?? 0) > 0);
        if (played.length >= 3) out.push({ id: 'top', label: 'Più ascoltati', items: played.slice(0, 4) });
        return out;
    }, [beats]);
    const [tab, setTab] = useState(tabs[0]?.id);
    const active = tabs.find((t) => t.id === tab) ?? tabs[0];
    if (!active) return null;
    return (
        <section id="in-evidenza" className="section">
            <SectionTitle kicker="Scelti per te" title="Beat in evidenza" />
            <div className="-mt-4 mb-6 flex gap-6 overflow-x-auto border-b border-cream/10" role="tablist">
                {tabs.map((t) => (
                    <button key={t.id} role="tab" aria-selected={t.id === active.id} onClick={() => setTab(t.id)} className={`tab-btn ${t.id === active.id ? 'tab-btn--on' : ''}`}>
                        {t.label}
                    </button>
                ))}
            </div>
            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {active.items.map((b) => (
                    <div key={b.slug} className="w-[62vw] max-w-[260px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                        <BeatCard beat={b} isNew={fresh.has(b.slug)} />
                    </div>
                ))}
            </div>
        </section>
    );
}

// "Ultime release": le tre uscite pubblicate più recenti (dal pannello). Senza uscite pubblicate non compare.
export function LatestReleases() {
    const { releases } = useCatalog();
    const list = releases.slice(0, 3);
    if (!list.length) return null;
    return (
        <section id="ultime-release" className="section !pb-0">
            <SectionTitle kicker="Ultime uscite" title="Ultime release" />
            <div className="-mt-4 grid gap-4 sm:grid-cols-3">
                {list.map((r) => {
                    const main = r.links.spotify || r.links.youtube || Object.values(r.links)[0] || r.videoUrl;
                    return (
                        <a
                            key={r.slug}
                            href={main || '#discografia'}
                            {...(main ? { target: '_blank', rel: 'noreferrer' } : {})}
                            className="reveal group flex items-center gap-4 border border-cream/10 bg-[#081127] p-3 transition hover:border-neon/50"
                        >
                            <span className="relative block h-20 w-20 shrink-0 overflow-hidden bg-[#0a1430]">
                                {r.cover ? (
                                    <img src={r.cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                                ) : (
                                    <span className="grid h-full place-items-center font-display text-xl font-bold text-neon/40">JSF</span>
                                )}
                            </span>
                            <span className="min-w-0">
                                <span className="block font-display text-[10px] font-bold uppercase tracking-widest text-neon">{releaseKinds[r.kind]}</span>
                                <span className="block truncate font-display text-lg font-bold uppercase text-cream">{r.title}</span>
                                {r.artists && <span className="block truncate text-sm text-cream/60">{r.artists}</span>}
                                {r.releaseDate && <span className="block text-xs text-cream/45">{new Date(`${r.releaseDate}T12:00:00`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</span>}
                            </span>
                        </a>
                    );
                })}
            </div>
        </section>
    );
}
