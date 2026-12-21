import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { contactLinks, genres, formatPrice, formatTime, producer, services, type Beat } from './data';
import { useCatalog } from './catalog';
import { CartButton, useAddToCart, useCart } from './cart';
import { FireProgress, HeroVisualizer, useBass, useSpotlight } from './motion';
import { usePlayer } from './player';
import {
    CartIcon,
    CloseIcon,
    EqBars,
    ExitArrow,
    InstagramIcon,
    MailIcon,
    NextIcon,
    PauseIcon,
    PlayIcon,
    PrevIcon,
    SpotifyIcon,
    VolumeIcon,
    WhatsappIcon,
    YoutubeIcon
} from './ui';

const navLinks = [
    { href: '/#beat', label: 'Beat' },
    { href: '/#licenze', label: 'Licenze' },
    { href: '/#servizi', label: 'Servizi' },
    { href: '#chi-sono', label: 'Chi sono' },
    { href: '/#contatti', label: 'Contatti' }
];

export function Nav() {
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    return (
        <header
            className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled || open ? 'bg-ink/90 backdrop-blur border-b border-cream/10' : ''}`}
        >
            <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                <Link href="/#top" className="flex items-center gap-3" aria-label={`${producer.name} – home`}>
                    <img src="/images/jsf/monogram-sm.webp" alt="" width="44" height="32" className="h-8 w-auto" />
                    <span className="hidden font-display text-sm font-bold uppercase tracking-[0.2em] text-cream sm:block">{producer.name}</span>
                </Link>
                <div className="hidden items-center gap-8 md:flex">
                    {navLinks.map((l) => (
                        <Link key={l.href} href={l.href} className="nav-link">
                            {l.label}
                        </Link>
                    ))}
                    <Link href="/#contatti" className="btn-neon !py-2 !px-4 text-xs">
                        Beat su misura
                    </Link>
                    <CartButton />
                </div>
                <div className="flex items-center gap-1 md:hidden">
                    <CartButton />
                    <button className="p-2 text-cream" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
                        {open ? <CloseIcon className="h-6 w-6" /> : <span className="block h-0.5 w-6 bg-cream shadow-[0_7px_0_#fbf5e0,0_-7px_0_#fbf5e0]" />}
                    </button>
                </div>
            </nav>
            {open && (
                <div className="flex flex-col gap-1 border-t border-cream/10 px-4 pb-6 pt-2 md:hidden">
                    {navLinks.map((l) => (
                        <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="py-3 font-display text-2xl font-bold uppercase text-cream">
                            {l.label}
                        </Link>
                    ))}
                </div>
            )}
        </header>
    );
}

export function Hero() {
    const { toggle, current, playing } = usePlayer();
    const { beats, licenses, home } = useCatalog();
    const featured = beats.find((b) => b.featured) ?? beats[0];
    const isOn = current?.slug === featured.slug && playing;
    const ref = useSpotlight<HTMLElement>();
    return (
        <section ref={ref} id="top" className="hero relative flex min-h-[100svh] items-center overflow-hidden pt-16">
            {home.heroImage && <div className="hero-photo" style={{ backgroundImage: `url(${JSON.stringify(home.heroImage)})` }} aria-hidden="true" />}
            <div className="hero-grid" aria-hidden="true" />
            <div className="hero-glow" aria-hidden="true" />
            <div className="hero-spot" aria-hidden="true" />
            <HeroVisualizer />
            <div className="hero-vignette" aria-hidden="true" />
            <div className="hero-grain" aria-hidden="true" />
            <div className="relative mx-auto grid w-full max-w-6xl items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 md:grid-cols-[1.1fr_1fr] md:gap-12 md:py-16">
                <div className="hero-content order-2 md:order-1">
                    <p className="intro eyebrow mb-6" style={{ animationDelay: '0.1s' }}>
                        <ExitArrow className="h-4 w-4 text-neon" /> {home.heroKicker}
                    </p>
                    <h1
                        className="intro font-display text-5xl font-bold uppercase leading-[0.95] text-cream sm:text-6xl lg:text-7xl"
                        style={{ animationDelay: '0.2s' }}
                    >
                        Premi play.
                        <br />
                        <span className="glitch text-neon text-glow" data-text="Sei fuori.">
                            Sei fuori.
                        </span>
                    </h1>
                    <p className="intro mt-5 max-w-md text-base text-cream/75 sm:mt-6 sm:text-lg" style={{ animationDelay: '0.35s' }}>
                        {home.heroText}
                    </p>
                    <div className="intro mt-7 flex flex-wrap gap-3 sm:mt-10 sm:gap-4" style={{ animationDelay: '0.5s' }}>
                        <button onClick={() => toggle(featured)} className="btn-neon">
                            {isOn ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
                            {isOn ? 'Pausa' : `Ascolta “${featured.title}”`}
                        </button>
                        <a href="#beat" className="btn-ghost">
                            Tutti i beat
                        </a>
                    </div>
                    <dl className="intro mt-10 grid sm:mt-14 max-w-md grid-cols-3 gap-6 border-t border-cream/10 pt-6" style={{ animationDelay: '0.65s' }}>
                        <div>
                            <dt className="stat-label">Beat</dt>
                            <dd className="stat-value">{beats.length}</dd>
                        </div>
                        <div>
                            <dt className="stat-label">BPM</dt>
                            <dd className="stat-value">
                                {Math.min(...beats.map((b) => b.bpm))}–{Math.max(...beats.map((b) => b.bpm))}
                            </dd>
                        </div>
                        <div>
                            <dt className="stat-label">Licenze da</dt>
                            <dd className="stat-value">{formatPrice(Math.min(...licenses.filter((l) => l.price).map((l) => l.price as number)))}</dd>
                        </div>
                    </dl>
                </div>
                <div className="hero-logo intro-logo order-1 flex justify-center md:order-2">
                    <div className="logo-float w-28 sm:w-44 md:w-full md:max-w-xs">
                        <img src="/images/jsf/logo.webp" alt={`Logo ${producer.name}`} width="800" height="882" fetchPriority="high" className="logo-beat h-auto w-full" />
                    </div>
                </div>
            </div>
            <a
                href="#beat"
                className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-xs uppercase tracking-[0.3em] text-cream/40 hover:text-neon md:block"
            >
                Scroll ↓
            </a>
        </section>
    );
}

export function SectionTitle({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
    return (
        <div className="reveal section-title relative isolate mb-12 max-w-2xl">
            {/* parola gigante in trasparenza che scorre di lato mentre scendi */}
            <span className="ghost-word" data-drift="0.35" aria-hidden="true">
                {kicker}
            </span>
            <p className="eyebrow mb-4">
                <span className="eyebrow-line h-px w-8 bg-neon" /> {kicker}
            </p>
            <h2 className="title-wipe font-display text-4xl font-bold uppercase leading-none text-cream sm:text-5xl">{title}</h2>
            {children && <p className="mt-4 text-cream/60">{children}</p>}
        </div>
    );
}

const Check = ({ on }: { on: boolean }) =>
    on ? (
        <span className="text-neon" aria-label="Incluso">
            ✓
        </span>
    ) : (
        <span className="text-cream/25" aria-label="Non incluso">
            —
        </span>
    );

export function Licenses() {
    const { licenses } = useCatalog();
    const perks = Array.from(new Set(licenses.flatMap((l) => l.perks)));
    const formats: [string, string][] = [
        ['mp3', 'MP3'],
        ['wav', 'WAV'],
        ['stems', 'Multitraccia (stems)']
    ];
    const hasDeliver = licenses.some((l) => l.deliver?.length);
    return (
        <section id="licenze" className="section">
            <SectionTitle kicker="Licenze" title="Scegli come usarlo">
                Prezzi per singolo beat. Nessun limite di stream: scegli solo la qualità dei file. Su ogni licenza resta il tag del producer e il credit “prod.
                JSF” è obbligatorio.
            </SectionTitle>

            {/* Tabella comparativa (tablet e desktop) */}
            <div className="reveal hidden overflow-hidden border border-cream/10 md:block">
                <table className="lic-table w-full text-left text-sm">
                    <caption className="sr-only">Confronto licenze</caption>
                    <thead>
                        <tr>
                            <th scope="col" className="w-[28%]">
                                <span className="sr-only">Caratteristica</span>
                            </th>
                            {licenses.map((l) => (
                                <th key={l.id} scope="col" className={l.highlight ? 'lic-hot' : ''}>
                                    {l.highlight && <span className="lic-badge">Consigliata</span>}
                                    <span className="block font-display text-lg font-bold uppercase text-cream">{l.name}</span>
                                    <span className={`mt-1 block font-display font-bold text-neon ${l.price === null ? 'text-lg' : 'text-3xl'}`}>
                                        {formatPrice(l.price)}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <th scope="row">File</th>
                            {licenses.map((l) => (
                                <td key={l.id} className={l.highlight ? 'lic-hot' : ''}>
                                    {l.files}
                                </td>
                            ))}
                        </tr>
                        {hasDeliver &&
                            formats.map(([k, label]) => (
                                <tr key={k}>
                                    <th scope="row">{label}</th>
                                    {licenses.map((l) => (
                                        <td key={l.id} className={l.highlight ? 'lic-hot' : ''}>
                                            {l.price === null ? (
                                                <span className="text-cream/60">Su accordo</span>
                                            ) : (
                                                <Check on={Boolean(l.deliver?.includes(k))} />
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        {perks.map((p) => (
                            <tr key={p}>
                                <th scope="row">{p}</th>
                                {licenses.map((l) => (
                                    <td key={l.id} className={l.highlight ? 'lic-hot' : ''}>
                                        <Check on={l.perks.includes(p)} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                        <tr>
                            <th scope="row">
                                <span className="sr-only">Azione</span>
                            </th>
                            {licenses.map((l) => (
                                <td key={l.id} className={l.highlight ? 'lic-hot' : ''}>
                                    <a
                                        href={l.price === null ? '#contatti' : '#beat'}
                                        className={`${l.highlight ? 'btn-neon' : 'btn-ghost'} w-full justify-center !px-3 text-xs`}
                                    >
                                        {l.price === null ? 'Richiedi' : 'Scegli un beat'}
                                    </a>
                                </td>
                            ))}
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Schede compatte (telefono) */}
            <div className="grid gap-3 md:hidden">
                {licenses.map((l, i) => (
                    <div key={l.id} className={`reveal license !p-5 ${l.highlight ? 'license--hot' : ''}`} style={{ transitionDelay: `${i * 70}ms` }}>
                        {l.highlight && <span className="lic-badge !left-5">Consigliata</span>}
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="font-display text-xl font-bold uppercase text-cream">{l.name}</h3>
                            <p className={`font-display font-bold text-neon ${l.price === null ? 'text-base' : 'text-2xl'}`}>{formatPrice(l.price)}</p>
                        </div>
                        <p className="mt-1 text-sm text-cream/65">{l.files}</p>
                        <ul className="mt-3 grid gap-1 text-[13px] text-cream/80">
                            {l.perks.map((p) => (
                                <li key={p} className="flex gap-2">
                                    <span className="text-neon">▸</span> {p}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}

export function Services() {
    return (
        <section id="servizi" className="section">
            <SectionTitle kicker="Servizi" title="Oltre i beat" />
            <div className="grid gap-px overflow-hidden border border-cream/10 bg-cream/10 md:grid-cols-3">
                {services.map((s, i) => (
                    <div
                        key={s.title}
                        style={{ transitionDelay: `${i * 90}ms` }}
                        className="reveal reveal--up-far group bg-ink p-8 transition-colors hover:bg-[#0d1a3a]"
                    >
                        <span className="font-display text-sm text-neon">0{i + 1}</span>
                        <h3 className="mt-4 font-display text-2xl font-bold uppercase text-cream">{s.title}</h3>
                        <p className="mt-3 text-cream/60">{s.text}</p>
                        <a
                            href="#contatti"
                            className="mt-6 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-cream/70 group-hover:text-neon"
                        >
                            Richiedi <ExitArrow className="h-4 w-4" />
                        </a>
                    </div>
                ))}
            </div>
        </section>
    );
}

// Video YouTube in evidenza: prima solo la copertina (leggera), il player parte al click
function FeaturedVideo() {
    const { playing, toggle } = usePlayer();
    const [on, setOn] = useState(false);
    const url = producer.contacts.video;
    const id = url?.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1];
    if (!id) return null;
    const start = () => {
        if (playing) toggle(); // metto in pausa il beat se sta suonando
        setOn(true);
    };
    return (
        <div className="reveal reveal--zoom mt-20">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-cream/10 pb-4">
                <div>
                    <p className="eyebrow mb-3">
                        <span className="h-px w-8 bg-neon" /> Video
                    </p>
                    <h3 className="font-display text-3xl font-bold uppercase leading-none text-cream sm:text-4xl">Guarda il video</h3>
                </div>
                {producer.contacts.youtube && (
                    <a
                        href={producer.contacts.youtube}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-cream/70 hover:text-neon"
                    >
                        <YoutubeIcon className="h-4 w-4" /> Vai al canale
                    </a>
                )}
            </div>
            <div className="video-frame">
                {on ? (
                    <iframe
                        title="Video di Jacopo Sei Fuori su YouTube"
                        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full"
                    />
                ) : (
                    <button type="button" onClick={start} className="video-poster" aria-label="Riproduci il video">
                        <img
                            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
                            alt=""
                            loading="lazy"
                            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
                        />
                        <span className="video-play">
                            <PlayIcon className="ml-1 h-8 w-8" />
                        </span>
                    </button>
                )}
            </div>
        </div>
    );
}

// Brani usciti prodotti da JSF: player Spotify incorporato (caricato solo quando serve)
function Released() {
    const id = producer.contacts.playlist.split('/playlist/')[1]?.split('?')[0];
    if (!id) return null;
    return (
        <div className="reveal reveal--zoom mt-20">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-cream/10 pb-4">
                <div>
                    <p className="eyebrow mb-3">
                        <span className="h-px w-8 bg-neon" /> Discografia
                    </p>
                    <h3 className="font-display text-3xl font-bold uppercase leading-none text-cream sm:text-4xl">Brani usciti prodotti da me</h3>
                </div>
                <a
                    href={producer.contacts.playlist}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-cream/70 hover:text-neon"
                >
                    <SpotifyIcon className="h-4 w-4" /> Apri la playlist
                </a>
            </div>
            <div className="spotify-frame">
                <iframe
                    title="Brani prodotti da JSF su Spotify"
                    src={`https://open.spotify.com/embed/playlist/${id}?utm_source=generator&theme=0`}
                    width="100%"
                    height="452"
                    loading="lazy"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    className="block w-full bg-[#0e1830]"
                />
            </div>
        </div>
    );
}

export function About() {
    const { home } = useCatalog();
    const story = home.aboutText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
    return (
        <section id="chi-sono" className="section">
            <div className="grid items-center gap-12 md:grid-cols-2">
                <div className="reveal reveal--left about-frame relative mx-auto aspect-square w-full max-w-md">
                    <div className="absolute inset-0 border border-neon/40" />
                    {home.aboutImage ? (
                        <div className="absolute inset-3 overflow-hidden">
                            <img src={home.aboutImage} alt={producer.name} loading="lazy" className="h-full w-full object-cover" />
                        </div>
                    ) : (
                        <div className="absolute inset-3 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(76,141,255,0.18),transparent_65%)]">
                            <img src="/images/jsf/monogram.webp" alt="" width="600" height="441" loading="lazy" className="parallax h-auto w-2/3" data-parallax="0.12" />
                        </div>
                    )}
                    <span className="absolute -bottom-3 -right-3 bg-neon px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-ink">
                        {producer.tag}
                    </span>
                </div>
                <div>
                    <SectionTitle kicker="Chi sono" title={home.aboutTitle || producer.name} />
                    {/* TODO: sostituisci con la tua bio reale (città, anni di produzione, artisti, placement) */}
                    <div className="-mt-6 flex flex-col gap-4 text-lg text-cream/75">
                        {story.length ? (
                            story.map((p, i) => <p key={i}>{p}</p>)
                        ) : (
                            <>
                                <p>
                                    Sono Jacopo, in arte <strong className="text-cream">{producer.name}</strong>. Produco beat trap, hip hop, boom bap e philly
                                    con un obiettivo semplice: farti uscire di testa al primo ascolto.
                                </p>
                                <p>
                                    808 che spingono, melodie scure e bounce che resta in testa. Lavoro con artisti emergenti e non: dal beat in licenza al
                                    pezzo costruito da zero insieme.
                                </p>
                            </>
                        )}
                    </div>
                    {(home.philosophy || home.movement) && (
                        <figure className="mt-8 border-l-2 border-neon pl-5">
                            {home.philosophy && (
                                <blockquote className="font-display text-2xl font-bold uppercase leading-tight text-cream">«{home.philosophy}»</blockquote>
                            )}
                            {home.movement && (
                                <figcaption className="mt-2 font-display text-xs font-bold uppercase tracking-[0.3em] text-neon">{home.movement}</figcaption>
                            )}
                        </figure>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a href="#contatti" className="btn-neon">
                            Lavoriamo insieme
                        </a>
                        <a href={producer.contacts.playlist} target="_blank" rel="noreferrer" className="btn-ghost">
                            <SpotifyIcon className="h-4 w-4" /> Ascolta su Spotify
                        </a>
                        <Socials />
                    </div>
                </div>
            </div>
            <FeaturedVideo />
            <Released />
        </section>
    );
}

function Socials() {
    const { instagram, youtube, spotify } = producer.contacts;
    const items = [
        instagram && { href: `https://instagram.com/${instagram}`, label: 'Instagram', icon: <InstagramIcon /> },
        youtube && { href: youtube, label: 'YouTube', icon: <YoutubeIcon /> },
        spotify && { href: spotify, label: 'Spotify', icon: <SpotifyIcon /> }
    ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];
    return (
        <div className="flex gap-2">
            {items.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} className="social">
                    {s.icon}
                </a>
            ))}
        </div>
    );
}

const requestTypes = ['Licenza beat', 'Beat su misura', 'Mix & Master', 'Collab', 'Altro'];

export function Contact() {
    const [form, setForm] = useState({ name: '', artist: '', type: requestTypes[0], message: '' });
    const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
    const message = `Ciao Jacopo! Sono ${form.name || '…'}${form.artist ? ` (${form.artist})` : ''}.\nRichiesta: ${form.type}\n\n${form.message}`;
    const links = contactLinks(message, `${form.type} – ${form.name || 'nuovo contatto'}`);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        window.open(links.whatsapp, '_blank', 'noopener');
    };
    return (
        <section id="contatti" className="section">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
                <div>
                    <SectionTitle kicker="Contatti" title="Facciamo uscire il prossimo pezzo">
                        Scrivimi per licenze, esclusive, beat su misura o collab. Rispondo personalmente.
                    </SectionTitle>
                    <div className="flex flex-col gap-3">
                        <a href={`mailto:${producer.contacts.email}`} className="contact-line">
                            <MailIcon /> {producer.contacts.email}
                        </a>
                        <a href={`https://instagram.com/${producer.contacts.instagram}`} target="_blank" rel="noreferrer" className="contact-line">
                            <InstagramIcon /> @{producer.contacts.instagram}
                        </a>
                        <a href={`https://wa.me/${producer.contacts.whatsapp}`} target="_blank" rel="noreferrer" className="contact-line">
                            <WhatsappIcon /> WhatsApp
                        </a>
                        {producer.contacts.youtube && (
                            <a href={producer.contacts.youtube} target="_blank" rel="noreferrer" className="contact-line">
                                <YoutubeIcon /> YouTube · @jacoposeifuori
                            </a>
                        )}
                    </div>
                </div>
                <form onSubmit={submit} className="reveal reveal--right flex flex-col gap-4 border border-cream/10 bg-[#070e20] p-6 sm:p-8">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="field">
                            <span>Nome</span>
                            <input required value={form.name} onChange={set('name')} className="input" autoComplete="name" />
                        </label>
                        <label className="field">
                            <span>Nome d'arte</span>
                            <input value={form.artist} onChange={set('artist')} className="input" />
                        </label>
                    </div>
                    <label className="field">
                        <span>Cosa ti serve</span>
                        <select value={form.type} onChange={set('type')} className="input">
                            {requestTypes.map((t) => (
                                <option key={t}>{t}</option>
                            ))}
                        </select>
                    </label>
                    <label className="field">
                        <span>Messaggio</span>
                        <textarea
                            required
                            rows={5}
                            value={form.message}
                            onChange={set('message')}
                            className="input resize-none"
                            placeholder="Raccontami il progetto, le reference, le tempistiche…"
                        />
                    </label>
                    <div className="mt-2 flex flex-wrap gap-3">
                        <button type="submit" className="btn-neon">
                            <WhatsappIcon className="h-4 w-4" /> Invia su WhatsApp
                        </button>
                        <a
                            href={links.email}
                            className="btn-ghost"
                            onClick={(e) => {
                                if (!form.name || !form.message) {
                                    e.preventDefault();
                                    (e.currentTarget.closest('form') as HTMLFormElement).reportValidity();
                                }
                            }}
                        >
                            <MailIcon className="h-4 w-4" /> Invia via email
                        </a>
                    </div>
                </form>
            </div>
        </section>
    );
}

export function Footer() {
    return (
        <footer className="border-t border-cream/10 px-4 pb-32 pt-12 sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
                <div className="flex items-center gap-4">
                    <img src="/images/jsf/monogram-sm.webp" alt="" width="54" height="40" loading="lazy" className="h-10 w-auto" />
                    <p className="text-sm text-cream/50">
                        © {new Date().getFullYear()} {producer.name}. Tutti i diritti riservati.
                    </p>
                </div>
                <Socials />
            </div>
            <nav
                className="mx-auto mt-8 flex max-w-6xl flex-wrap justify-center gap-x-6 gap-y-2 text-xs uppercase tracking-wider text-cream/55 md:justify-start"
                aria-label="Link legali"
            >
                <Link href="/condizioni-licenza/" className="hover:text-neon">
                    Condizioni di licenza
                </Link>
                <Link href="/privacy/" className="hover:text-neon">
                    Privacy
                </Link>
                <Link href="/cookie/" className="hover:text-neon">
                    Cookie
                </Link>
                <Link href="/ordini/" className="hover:text-neon">
                    I miei ordini
                </Link>
            </nav>
        </footer>
    );
}

export function PlayerBar({ onBuy }: { onBuy: (b: Beat, license?: string) => void }) {
    const { current, playing, time, duration, toggle, seek, next, prev, volume, setVolume } = usePlayer();
    const ref = useBass<HTMLDivElement>();
    if (!current) return null;
    const d = duration || current.duration;
    return (
        <div ref={ref} className={`player-bar ${playing ? 'player-bar--on' : ''}`}>
            {/* miccia che brucia su mobile, appoggiata sul bordo superiore */}
            <FireProgress progress={time / d} onSeek={seek} className="fire--mobile" />
            <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
                <div className="flex items-center gap-0.5 sm:gap-1">
                    <button onClick={prev} className="p-1.5 text-cream/70 hover:text-cream sm:p-2" aria-label="Precedente">
                        <PrevIcon className="h-4 w-4" />
                    </button>
                    <button onClick={() => toggle()} className="play-btn !h-10 !w-10 sm:!h-11 sm:!w-11" aria-label={playing ? 'Pausa' : 'Play'}>
                        {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="ml-0.5 h-4 w-4" />}
                    </button>
                    <button onClick={next} className="p-1.5 text-cream/70 hover:text-cream sm:p-2" aria-label="Successivo">
                        <NextIcon className="h-4 w-4" />
                    </button>
                </div>
                <div className="min-w-0 sm:w-40">
                    <p className="truncate font-display text-sm font-bold uppercase text-cream">{current.title}</p>
                    <p className="text-[11px] uppercase tracking-wider text-cream/50">
                        <span className="sm:hidden tabular-nums text-neon">
                            {formatTime(time)} / {formatTime(d)} ·{' '}
                        </span>
                        {current.bpm} BPM<span className="hidden sm:inline"> · {current.key}</span>
                    </p>
                </div>
                <span className="hidden w-10 text-right text-xs tabular-nums text-cream/50 sm:block">{formatTime(time)}</span>
                <div className="hidden min-w-0 flex-1 sm:block">
                    <FireProgress progress={time / d} onSeek={seek} />
                </div>
                <span className="hidden w-10 text-xs tabular-nums text-cream/50 sm:block">{formatTime(d)}</span>
                <label className="hidden items-center gap-2 text-cream/60 lg:flex">
                    <VolumeIcon className="h-4 w-4" />
                    <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={volume}
                        onChange={(e) => setVolume(Number(e.target.value))}
                        className="range w-20"
                        aria-label="Volume"
                    />
                </label>
                <button
                    onClick={() => onBuy(current)}
                    className="btn-buy ml-auto !px-2.5 !py-1.5 sm:ml-0 sm:!px-3 sm:!py-2"
                    aria-label={`Acquista ${current.title}`}
                >
                    <CartIcon />
                    <span>{formatPrice(current.priceFrom)}</span>
                </button>
            </div>
        </div>
    );
}

export function LicenseModal({ beat, initial, onClose }: { beat: Beat | null; initial?: string; onClose: () => void }) {
    const { licenses, live } = useCatalog();
    const addToCart = useAddToCart();
    const { has } = useCart();
    const [licenseId, setLicenseId] = useState('wav');
    // Se arrivi dalla scelta rapida di una licenza, parte già selezionata
    useEffect(() => {
        if (beat) setLicenseId(initial ?? 'wav');
    }, [beat, initial]);
    useEffect(() => {
        if (!beat) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [beat, onClose]);
    if (!beat) return null;
    const license = licenses.find((l) => l.id === licenseId) ?? licenses[0];
    const buyable = Boolean(beat.buyable?.includes(license.id));
    const inCart = has(beat.slug);
    const exclusiveGone = license.price === null && beat.exclusiveAvailable === false;
    const message = `Ciao Jacopo! Vorrei la licenza ${license.name} (${formatPrice(license.price)}) per il beat "${beat.title}" (${beat.bpm} BPM, ${beat.key}).`;
    const links = contactLinks(message, `Licenza ${license.name} – ${beat.title}`);
    const copyAndOpenIg = async () => {
        try {
            await navigator.clipboard.writeText(message);
        } catch {
            /* clipboard non disponibile: il DM si apre comunque */
        }
        window.open(links.instagram, '_blank', 'noopener');
    };
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="license-title"
                className="modal-in relative flex max-h-[88svh] w-full max-w-2xl flex-col border border-cream/15 bg-ink sm:max-h-[92svh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="overflow-y-auto overscroll-contain p-5 sm:p-8">
                    <button onClick={onClose} className="absolute right-3 top-3 p-2 text-cream/60 hover:text-cream" aria-label="Chiudi">
                        <CloseIcon />
                    </button>
                    <p className="eyebrow mb-1 sm:mb-2">Acquista licenza</p>
                    <h2 id="license-title" className="pr-10 font-display text-2xl font-bold uppercase text-cream sm:text-3xl">
                        {beat.title}
                    </h2>
                    <p className="text-xs uppercase tracking-wider text-cream/55 sm:text-sm">
                        {beat.bpm} BPM · {beat.key} · {beat.tags.join(' / ')}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-3" role="radiogroup" aria-label="Licenza">
                        {licenses.map((l) => (
                            <button
                                key={l.id}
                                onClick={() => setLicenseId(l.id)}
                                role="radio"
                                aria-checked={l.id === licenseId}
                                className={`license-opt ${l.id === licenseId ? 'license-opt--on' : ''}`}
                            >
                                <span className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                                    <span className="font-display text-sm font-bold uppercase text-cream sm:text-base">{l.name}</span>
                                    <span className="font-display font-bold text-neon">{formatPrice(l.price)}</span>
                                </span>
                                <span className="mt-1 block text-left text-[11px] leading-snug text-cream/55 sm:text-xs">{l.files}</span>
                            </button>
                        ))}
                    </div>
                    <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-cream/75 sm:mt-5 sm:text-sm">
                        {license.perks.map((p) => (
                            <li key={p}>
                                <span className="text-neon">▸</span> {p}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="border-t border-cream/10 bg-ink px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-8 sm:pb-6 sm:pt-5">
                    {buyable ? (
                        <button
                            onClick={() => {
                                addToCart(beat, license.id);
                                onClose();
                            }}
                            className="btn-neon mb-3 w-full justify-center"
                        >
                            <CartIcon /> {inCart?.license === license.id ? 'Già nel carrello · apri' : `Aggiungi al carrello · ${formatPrice(license.price)}`}
                        </button>
                    ) : (
                        live &&
                        license.price !== null && (
                            <p className="mb-2.5 text-xs text-cream/60">
                                Questa licenza per ora si acquista scrivendomi: ti rispondo con i file e il pagamento.
                            </p>
                        )
                    )}
                    {exclusiveGone && <p className="mb-2.5 text-xs text-amber-200">L’esclusiva di questo beat non è più disponibile.</p>}
                    <p className="mb-2.5 text-xs text-cream/65 sm:mb-4 sm:text-sm">
                        <span className="font-bold text-cream">
                            {license.name} · {formatPrice(license.price)}
                        </span>{' '}
                        — {buyable ? 'oppure scrivimi' : 'scrivimi'} dove preferisci, il messaggio è già pronto.
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                        <a
                            href={links.whatsapp}
                            target="_blank"
                            rel="noreferrer"
                            className={`${buyable ? 'btn-ghost' : 'btn-neon'} justify-center !px-2 sm:!px-6`}
                        >
                            <WhatsappIcon className="h-4 w-4" /> <span className="max-sm:text-[11px]">WhatsApp</span>
                        </a>
                        <button onClick={copyAndOpenIg} className="btn-ghost justify-center !px-2 sm:!px-6" title="Copia il messaggio e apre i DM">
                            <InstagramIcon className="h-4 w-4" /> <span className="max-sm:text-[11px]">Instagram</span>
                        </button>
                        <a href={links.email} className="btn-ghost justify-center !px-2 sm:!px-6">
                            <MailIcon className="h-4 w-4" /> <span className="max-sm:text-[11px]">Email</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
