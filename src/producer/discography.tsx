import { useState } from 'react';
import { useCatalog } from './catalog';
import { releaseKinds, type Release } from './data';
import { SectionTitle } from './sections';

const linkLabel: Record<string, string> = {
    spotify: 'Spotify',
    apple: 'Apple Music',
    youtube: 'YouTube',
    amazon: 'Amazon Music',
    deezer: 'Deezer',
    soundcloud: 'SoundCloud',
    tidal: 'Tidal',
    instagram: 'Instagram'
};
const fmtDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

function ReleaseCard({ r }: { r: Release }) {
    const [open, setOpen] = useState(false);
    const hasMore = r.tracklist.length > 0 || Boolean(r.credits) || Boolean(r.description);
    return (
        <article className="reveal release-card flex flex-col">
            <div className="relative aspect-square overflow-hidden bg-[#0a1430]">
                {r.cover ? (
                    <img src={r.cover} alt={`Copertina di ${r.title}`} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                ) : (
                    <div className="grid h-full place-items-center font-display text-4xl font-bold text-neon/40">JSF</div>
                )}
                <span className="absolute left-3 top-3 bg-ink/85 px-2 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-neon">{releaseKinds[r.kind]}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
                <h3 className="font-display text-xl font-bold uppercase leading-tight text-cream">{r.title}</h3>
                {r.artists && <p className="text-sm text-cream/70">{r.artists}</p>}
                <p className="text-xs uppercase tracking-wider text-cream/55">{r.releaseDate ? fmtDate(r.releaseDate) : r.kind === 'upcoming' ? 'In arrivo' : ''}</p>
                {Object.keys(r.links).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                        {Object.entries(r.links).map(([k, url]) => (
                            <a key={k} href={url} target="_blank" rel="noreferrer" className="chip !px-2.5 !py-1 !text-[10px]">
                                {linkLabel[k] ?? k}
                            </a>
                        ))}
                        {r.videoUrl && (
                            <a href={r.videoUrl} target="_blank" rel="noreferrer" className="chip !px-2.5 !py-1 !text-[10px]">
                                Videoclip
                            </a>
                        )}
                    </div>
                )}
                {hasMore && (
                    <button className="mt-auto self-start pt-2 text-xs uppercase tracking-wider text-neon" onClick={() => setOpen(!open)} aria-expanded={open}>
                        {open ? 'Chiudi' : 'Tracklist e crediti'}
                    </button>
                )}
                {open && (
                    <div className="flex flex-col gap-3 border-t border-cream/10 pt-3 text-sm text-cream/75">
                        {r.description && <p>{r.description}</p>}
                        {r.tracklist.length > 0 && (
                            <ol className="flex list-decimal flex-col gap-1 pl-5">
                                {r.tracklist.map((t, i) => (
                                    <li key={i}>
                                        {t.title}
                                        {t.feat && <span className="text-cream/55"> feat. {t.feat}</span>}
                                        {t.duration && <span className="text-cream/45"> · {t.duration}</span>}
                                    </li>
                                ))}
                            </ol>
                        )}
                        {r.credits && <p className="whitespace-pre-line text-xs text-cream/60">{r.credits}</p>}
                    </div>
                )}
            </div>
        </article>
    );
}

// Discografia: compare solo con almeno un'uscita pubblicata dal pannello
export function Discography() {
    const { releases } = useCatalog();
    const [kind, setKind] = useState<string>('all');
    if (!releases.length) return null;
    const kinds = Array.from(new Set(releases.map((r) => r.kind)));
    const list = kind === 'all' ? releases : releases.filter((r) => r.kind === kind);
    return (
        <section id="discografia" className="section">
            <SectionTitle kicker="Discografia" title="Uscite e produzioni">
                EP, singoli, collaborazioni e brani prodotti da JSF.
            </SectionTitle>
            {kinds.length > 1 && (
                <div className="chip-row -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                    {['all', ...kinds].map((k) => (
                        <button key={k} onClick={() => setKind(k)} className={`chip shrink-0 ${kind === k ? 'chip--on' : ''}`} aria-pressed={kind === k}>
                            {k === 'all' ? 'Tutto' : releaseKinds[k as Release['kind']]}
                        </button>
                    ))}
                </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {list.map((r) => (
                    <ReleaseCard key={r.slug} r={r} />
                ))}
            </div>
        </section>
    );
}
