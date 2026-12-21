import Link from 'next/link';
import { useState } from 'react';
import type { GetServerSideProps } from 'next';
import { formatPrice, formatTime, producer, type Beat, type Catalog } from '../../producer/data';
import { useCatalog } from '../../producer/catalog';
import { usePlayer } from '../../producer/player';
import { useBuy } from '../../producer/shell';
import { useAddToCart, useCart } from '../../producer/cart';
import { SeoHead, SITE } from '../../producer/seo';
import { BeatCover, CartIcon, EqBars, PauseIcon, PlayIcon, Waveform } from '../../producer/ui';
import { BeatCard } from '../../producer/highlights';
import { beatPath, newSlugs, similarBeats } from '../../producer/beat-utils';

const isoDuration = (s: number) => `PT${Math.floor(s / 60)}M${s % 60}S`;

export default function BeatPage({ slug }: { slug: string }) {
    const { beats, licenses } = useCatalog();
    const beat = beats.find((b) => b.slug === slug) as Beat;
    const { current, playing, toggle, play, seek, time, duration } = usePlayer();
    const buy = useBuy();
    const addToCart = useAddToCart();
    const { items } = useCart();
    const [copied, setCopied] = useState(false);
    const isCurrent = current?.slug === beat.slug;
    const isOn = isCurrent && playing;
    const progress = isCurrent ? time / (duration || beat.duration) : 0;
    const similar = similarBeats(beat, beats, 4);
    const fresh = newSlugs(beats);
    const path = beatPath(beat.slug);
    const priced = licenses.filter((l) => l.price !== null);
    const buyable = beat.buyable ?? [];

    const share = async () => {
        const url = `${location.origin}${path}`;
        try {
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ title: `${beat.title} – prod. JSF`, url });
            else await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            /* condivisione annullata */
        }
    };

    const description =
        beat.description?.slice(0, 155) ||
        `${beat.title}: beat ${beat.tags.join(' / ').toLowerCase()} a ${beat.bpm} BPM in ${beat.key}${beat.mood ? `, mood ${beat.mood.toLowerCase()}` : ''}. Ascolta l'anteprima e scegli la licenza. prod. JSF.`;
    const image = beat.artwork || '/images/jsf/icon-512.png';
    const offers = priced
        .filter((l) => buyable.includes(l.id))
        .map((l) => ({ '@type': 'Offer', name: `Licenza ${l.name}`, price: (l.price as number).toFixed(2), priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: `${SITE}${path}` }));
    const jsonLd = [
        {
            '@context': 'https://schema.org',
            '@type': 'MusicRecording',
            name: beat.title,
            url: `${SITE}${path}`,
            image: image.startsWith('http') ? image : `${SITE}${image}`,
            duration: isoDuration(beat.duration),
            genre: beat.tags,
            byArtist: { '@type': 'Person', name: producer.name, url: SITE },
            audio: { '@type': 'AudioObject', contentUrl: beat.src.startsWith('http') ? beat.src : `${SITE}${beat.src}`, encodingFormat: 'audio/mpeg' },
            ...(offers.length ? { offers } : {})
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
                { '@type': 'ListItem', position: 2, name: 'Beat', item: `${SITE}/#beat` },
                { '@type': 'ListItem', position: 3, name: beat.title, item: `${SITE}${path}` }
            ]
        }
    ];

    return (
        <>
            <SeoHead title={`${beat.title} – ${beat.tags[0]} beat ${beat.bpm} BPM | prod. JSF`} description={description} path={path} image={image} type="music.song" jsonLd={jsonLd} />
            <section className="relative overflow-hidden pt-24 sm:pt-28">
                <div className="hero-grid" aria-hidden="true" />
                <div className="hero-glow" aria-hidden="true" />
                <div className="relative mx-auto max-w-6xl px-4 pb-12 sm:px-6">
                    <nav aria-label="Percorso" className="mb-6 text-xs uppercase tracking-wider text-cream/45">
                        <Link href="/" className="hover:text-neon">
                            Home
                        </Link>{' '}
                        /{' '}
                        <Link href="/#beat" className="hover:text-neon">
                            Beat
                        </Link>{' '}
                        / <span className="text-cream/70">{beat.title}</span>
                    </nav>
                    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,380px)_1fr] md:gap-12">
                        <div className="relative mx-auto w-full max-w-[300px] md:max-w-none">
                            <BeatCover beat={beat} className="beat-hero-cover aspect-square w-full text-7xl" />
                            <button onClick={() => toggle(beat)} className="pick-play !bottom-4 !right-4 !h-16 !w-16" aria-label={isOn ? `Pausa ${beat.title}` : `Riproduci ${beat.title}`}>
                                {isOn ? <PauseIcon className="h-6 w-6" /> : <PlayIcon className="ml-1 h-6 w-6" />}
                            </button>
                        </div>
                        <div className="min-w-0">
                            <p className="eyebrow mb-3 flex items-center gap-2">
                                {beat.tags.join(' · ')} {fresh.has(beat.slug) && <span className="badge-new">Nuovo</span>}
                            </p>
                            <h1 className="flex items-center gap-3 font-display text-5xl font-bold uppercase leading-none text-cream sm:text-6xl">
                                {beat.title} {isCurrent && <EqBars playing={playing} />}
                            </h1>
                            <p className="mt-2 font-display text-sm uppercase tracking-[0.3em] text-neon">{producer.tag}</p>
                            <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-cream/10 py-4 sm:grid-cols-4">
                                {[
                                    ['BPM', String(beat.bpm)],
                                    ['Tonalità', beat.key],
                                    ['Durata', formatTime(beat.duration)],
                                    ['Mood', beat.mood || '—']
                                ].map(([k, v]) => (
                                    <div key={k}>
                                        <dt className="stat-label">{k}</dt>
                                        <dd className="mt-1 font-display text-lg font-bold text-cream">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                            <div className="mt-6">
                                <Waveform
                                    peaks={beat.peaks}
                                    progress={progress}
                                    onSeek={(f) => {
                                        if (isCurrent) seek(f);
                                        else {
                                            play(beat);
                                            window.setTimeout(() => seek(f), 150);
                                        }
                                    }}
                                    className="h-16 sm:h-20"
                                    bars={110}
                                    active={isCurrent}
                                />
                                <div className="mt-2 flex justify-between text-xs text-cream/40">
                                    <span>{formatTime(isCurrent ? time : 0)}</span>
                                    <span>{formatTime(beat.duration)}</span>
                                </div>
                            </div>
                            <div className="mt-6 flex flex-wrap gap-3">
                                <button onClick={() => toggle(beat)} className="btn-neon">
                                    {isOn ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />} {isOn ? 'Pausa' : 'Ascolta anteprima'}
                                </button>
                                <button onClick={() => buy(beat)} className="btn-ghost">
                                    <CartIcon className="h-4 w-4" /> Licenze da {formatPrice(beat.priceFrom)}
                                </button>
                                <button onClick={share} className="chip">
                                    {copied ? 'Link copiato!' : 'Condividi'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
                {(beat.description || (beat.artists ?? []).length > 0) && (
                    <div className="mb-10 grid gap-6 md:grid-cols-2">
                        {beat.description && (
                            <div>
                                <h2 className="stat-label mb-2">Il beat</h2>
                                <p className="whitespace-pre-line text-cream/75">{beat.description}</p>
                            </div>
                        )}
                        {(beat.artists ?? []).length > 0 && (
                            <div>
                                <h2 className="stat-label mb-2">Per chi ascolta</h2>
                                <div className="flex flex-wrap gap-2">
                                    {beat.artists!.map((a) => (
                                        <span key={a} className="tag !text-sm !text-cream/75">
                                            {a}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <h2 className="font-display text-2xl font-bold uppercase text-cream">Licenze</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {licenses.map((l) => {
                        const online = buyable.includes(l.id);
                        const inCart = items.some((i) => i.slug === beat.slug && i.license === l.id);
                        const soldOut = l.id === 'exclusive' && beat.exclusiveAvailable === false;
                        return (
                            <div key={l.id} className={`quick-lic flex flex-col ${l.highlight ? 'quick-lic--hot' : ''}`}>
                                <span className="block font-display text-sm font-bold uppercase text-cream">{l.name}</span>
                                <span className="block font-display text-xl font-bold text-neon">{formatPrice(l.price)}</span>
                                <span className="mt-1 block flex-1 text-[11px] leading-snug text-cream/50">{l.files}</span>
                                {soldOut ? (
                                    <span className="mt-3 text-[11px] uppercase tracking-wider text-cream/40">Non più disponibile</span>
                                ) : online ? (
                                    <button onClick={() => addToCart(beat, l.id)} className="btn-neon mt-3 !px-3 !py-2 text-xs" disabled={inCart}>
                                        {inCart ? 'Nel carrello' : 'Aggiungi al carrello'}
                                    </button>
                                ) : (
                                    <button onClick={() => buy(beat, l.id)} className="btn-ghost mt-3 !px-3 !py-2 text-xs">
                                        {l.price === null ? 'Richiedi' : 'Richiedi il beat'}
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
                <p className="mt-3 text-xs text-cream/45">
                    Dettagli d&apos;uso nelle{' '}
                    <Link href="/condizioni-licenza/" className="underline hover:text-neon">
                        condizioni di licenza
                    </Link>
                    .
                </p>

                {similar.length > 0 && (
                    <div className="mt-14">
                        <h2 className="font-display text-2xl font-bold uppercase text-cream">Beat simili</h2>
                        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {similar.map((b) => (
                                <BeatCard key={b.slug} beat={b} isNew={fresh.has(b.slug)} />
                            ))}
                        </div>
                    </div>
                )}
                <div className="mt-12 text-center">
                    <Link href="/#beat" className="btn-ghost">
                        ← Tutti i beat
                    </Link>
                </div>
            </section>
        </>
    );
}
BeatPage.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog; slug: string }> = async ({ params, res }) => {
    const slug = String(params?.slug || '');
    const { catalogProps } = await import('../../server/props');
    const catalog = await catalogProps();
    if (!catalog.beats.some((b) => b.slug === slug)) return { notFound: true };
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    return { props: { catalog, slug } };
};
