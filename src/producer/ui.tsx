import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { usePlayer } from './player';

type IconProps = { className?: string };

export const PlayIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M7 4.5v15l13-7.5z" />
    </svg>
);

export const PauseIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
    </svg>
);

export const NextIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M5 5v14l10-7zM16 5h3v14h-3z" />
    </svg>
);

export const PrevIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M19 5v14L9 12zM5 5h3v14H5z" />
    </svg>
);

export const VolumeIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" stroke="none" />
        <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
    </svg>
);

export const CartIcon = ({ className = 'w-4 h-4' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
        <path d="M3 4h2.5l2.2 11h10.6L20.5 7H7" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="9.5" cy="19.5" r="1.4" fill="currentColor" />
        <circle cx="17" cy="19.5" r="1.4" fill="currentColor" />
    </svg>
);

export const CloseIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={className} aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
);

export const ExitArrow = ({ className = 'w-4 h-4' }: IconProps) => (
    // Richiama la porta con freccia del logo
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M3 3l7 3v15l-7-3zM12 10h5V6l7 6-7 6v-4h-5z" />
    </svg>
);

export const InstagramIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
);

export const WhatsappIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
    </svg>
);

export const MailIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
    </svg>
);

export const YoutubeIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z" />
    </svg>
);

export const SpotifyIcon = ({ className = 'w-5 h-5' }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.3-1.8-8.8-1a.6.6 0 1 1-.3-1.2c3.8-.9 7.1-.5 9.8 1.1.3.2.4.6.2.9zm1.2-2.7a.8.8 0 0 1-1 .3c-2.7-1.7-6.9-2.2-10.1-1.2a.8.8 0 1 1-.5-1.5c3.7-1.1 8.3-.6 11.4 1.4.4.2.5.7.2 1zm.1-2.8C14.7 9 9.4 8.8 6.3 9.7a.9.9 0 1 1-.6-1.8c3.6-1.1 9.4-.9 13.1 1.3a.9.9 0 1 1-.9 1.7z" />
    </svg>
);

// Waveform a barre su canvas. Le barre già ascoltate sono blu, con riflesso sotto;
// mentre il beat suona reagiscono all'audio vero (onda che parte dalla testina sui bassi
// + brillio sulle frequenze), la testina scorre fluida e il passaggio del mouse mostra dove salti.
export function Waveform({
    peaks,
    progress,
    onSeek,
    className = 'h-12',
    bars = 80,
    active = true
}: {
    peaks: number[];
    progress: number;
    onSeek?: (fraction: number) => void;
    className?: string;
    bars?: number;
    active?: boolean;
}) {
    const { playing, getSpectrum } = usePlayer();
    const live = active && playing;
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const st = useRef({ prog: progress, target: progress, hover: -1, levels: [] as number[], base: [] as number[], w: 0, h: 0, dpr: 1, active, live, t: 0 });
    const kick = useRef<() => void>(() => {});

    const base = useMemo(() => {
        const step = peaks.length / bars;
        return Array.from({ length: bars }, (_, i) => {
            const slice = peaks.slice(Math.floor(i * step), Math.floor((i + 1) * step) || Math.floor(i * step) + 1);
            return Math.max(0.08, Math.max(...slice));
        });
    }, [peaks, bars]);

    useEffect(() => {
        const s = st.current;
        s.base = base;
        s.levels = base.slice();
        kick.current();
    }, [base]);

    useEffect(() => {
        const s = st.current;
        s.target = progress;
        // salto (seek o cambio beat): niente inseguimento lento
        if (Math.abs(progress - s.prog) > 0.04 || !live) s.prog = progress;
        s.active = active;
        s.live = live;
        kick.current();
    }, [progress, active, live]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const s = st.current;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let raf = 0;
        let last = performance.now();
        let bass = 0;

        const resize = () => {
            // clientWidth ignora i transform delle scene (scale), il rect no
            s.dpr = Math.min(window.devicePixelRatio || 1, 2);
            s.w = canvas.clientWidth;
            s.h = canvas.clientHeight;
            canvas.width = Math.max(1, Math.round(s.w * s.dpr));
            canvas.height = Math.max(1, Math.round(s.h * s.dpr));
            draw();
        };

        const draw = () => {
            const { w, h, dpr, levels, prog, hover } = s;
            if (!w || !h) return;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            const n = levels.length;
            const slot = w / n;
            const bw = Math.max(1, slot * 0.62);
            const mid = h * 0.62; // linea di base: sopra l'onda, sotto il riflesso
            const up = mid - 1;
            const down = h - mid - 1;
            const px = prog * w;
            const grad = ctx.createLinearGradient(0, 0, 0, mid);
            grad.addColorStop(0, '#a9c8ff');
            grad.addColorStop(0.55, '#4c8dff');
            grad.addColorStop(1, '#2a5fd1');
            const idle = s.active ? 'rgba(251,245,224,0.26)' : 'rgba(251,245,224,0.16)';
            const hoverFill = 'rgba(169,200,255,0.45)';

            for (let i = 0; i < n; i++) {
                const v = Math.min(1, levels[i]);
                const x = i * slot + (slot - bw) / 2;
                const cx = x + bw / 2;
                const played = s.active && cx <= px;
                const hovered = hover >= 0 && cx <= hover * w && !played;
                const top = Math.max(1.5, v * up);
                const bot = Math.max(1, v * down * 0.7);
                ctx.fillStyle = played ? grad : hovered ? hoverFill : idle;
                ctx.beginPath();
                ctx.roundRect(x, mid - top, bw, top, Math.min(bw / 2, 3));
                ctx.fill();
                // riflesso
                ctx.globalAlpha = played ? 0.32 : 0.45;
                ctx.fillStyle = played ? '#4c8dff' : hovered ? hoverFill : idle;
                ctx.beginPath();
                ctx.roundRect(x, mid + 1.5, bw, bot, Math.min(bw / 2, 3));
                ctx.fill();
                ctx.globalAlpha = 1;
            }

            // testina luminosa
            if (s.active && prog > 0) {
                const glow = 6 + bass * 18;
                ctx.save();
                ctx.shadowColor = 'rgba(76,141,255,0.95)';
                ctx.shadowBlur = glow;
                ctx.fillStyle = '#e6efff';
                ctx.fillRect(px - 1, 0, 2, h);
                ctx.beginPath();
                ctx.arc(px, mid, 2.5 + bass * 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        };

        const tick = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const n = s.base.length;
            let moving = false;
            const data = s.live ? getSpectrum() : null;
            if (data && !still) {
                const b = (data[0] + data[1] + data[2] + data[3]) / (4 * 255);
                bass += (b * b - bass) * 0.35;
            } else bass *= 0.85;
            if (bass > 0.002) moving = true;
            // la testina scorre fluida fra un aggiornamento e l'altro
            if (s.live) {
                s.prog += (s.target - s.prog) * Math.min(1, dt * 6);
                moving = true;
            } else if (Math.abs(s.target - s.prog) > 0.0005) {
                s.prog = s.target;
            }
            s.t += dt;
            for (let i = 0; i < n; i++) {
                const x = (i + 0.5) / n;
                let target = s.base[i];
                if (data && !still) {
                    const d = (x - s.prog) / 0.07;
                    const near = Math.exp(-d * d);
                    const bin = data[2 + Math.floor((i * 37) % (data.length - 6))] / 255;
                    const ripple = 0.5 + 0.5 * Math.sin(s.t * 9 - Math.abs(x - s.prog) * 60);
                    target = s.base[i] * (1 + bass * near * 1.1 + bin * 0.22 * (0.6 + 0.4 * ripple));
                }
                const cur = s.levels[i] ?? target;
                const k = target > cur ? 0.45 : 0.14; // sale veloce, scende morbido
                const next = cur + (target - cur) * k;
                if (Math.abs(next - s.base[i]) > 0.002) moving = true;
                s.levels[i] = next;
            }
            draw();
            raf = moving ? requestAnimationFrame(tick) : 0;
        };

        kick.current = () => {
            if (!raf) {
                last = performance.now();
                raf = requestAnimationFrame(tick);
            }
        };

        const ro = new ResizeObserver(resize);
        ro.observe(canvas);
        resize();
        kick.current();
        return () => {
            ro.disconnect();
            cancelAnimationFrame(raf);
            kick.current = () => {};
        };
    }, [getSpectrum]);

    const fraction = (e: PointerEvent<HTMLCanvasElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    };

    return (
        <canvas
            ref={canvasRef}
            className={`${className} block w-full touch-manipulation ${onSeek ? 'cursor-pointer' : ''}`}
            onClick={(e) => onSeek?.(fraction(e as unknown as PointerEvent<HTMLCanvasElement>))}
            onPointerMove={(e) => {
                if (!onSeek || e.pointerType !== 'mouse') return;
                st.current.hover = fraction(e);
                kick.current();
            }}
            onPointerLeave={() => {
                st.current.hover = -1;
                kick.current();
            }}
            role={onSeek ? 'slider' : 'img'}
            aria-label="Waveform"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
        />
    );
}

// Piccolo equalizzatore animato per il beat in riproduzione
export const EqBars = ({ playing }: { playing: boolean }) => (
    <span className={`eq ${playing ? 'eq--on' : ''}`} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
    </span>
);

// Copertina del beat: l'artwork caricato dal pannello oppure una copertina grafica generata dall'onda del beat
export function BeatCover({ beat, className = 'h-12 w-12', label = true }: { beat: { title: string; artwork?: string | null; peaks: number[]; tags: string[] }; className?: string; label?: boolean }) {
    if (beat.artwork) return <img src={beat.artwork} alt={`Artwork di ${beat.title}`} loading="lazy" className={`beat-cover object-cover ${className}`} />;
    const n = 24;
    const step = Math.max(1, Math.floor(beat.peaks.length / n));
    const bars = Array.from({ length: n }, (_, i) => Math.max(0.12, beat.peaks[i * step] ?? 0.3));
    return (
        <span className={`beat-cover beat-cover--gen ${className}`} aria-hidden="true">
            <svg viewBox="0 0 48 48" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
                {bars.map((v, i) => (
                    <rect key={i} x={i * 2 + 0.3} y={48 - v * 40} width="1.3" height={v * 40} rx="0.6" fill="currentColor" opacity={0.25 + v * 0.45} />
                ))}
            </svg>
            {label && (
                <span className="absolute inset-0 flex flex-col gap-[0.25em] p-[9%]">
                    <span className="font-display text-[0.55em] font-bold uppercase leading-[0.95] text-cream">{beat.title}</span>
                    <span className="font-display text-[0.18em] font-bold uppercase tracking-[0.3em] text-neon">prod. JSF</span>
                </span>
            )}
        </span>
    );
}
