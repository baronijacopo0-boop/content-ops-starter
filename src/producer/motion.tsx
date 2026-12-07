import { useEffect, useRef } from 'react';
import { usePlayer } from './player';

const BAR_COUNT = 48;

// Barre dell'hero: animazione "idle" in CSS, poi seguono lo spettro reale del beat in riproduzione.
// Scrive anche --bass sull'elemento padre per far pulsare logo e glow a tempo.
export function HeroVisualizer() {
    const { getSpectrum, playing } = usePlayer();
    const wrapRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const wrap = wrapRef.current;
        const host = wrap?.parentElement;
        if (!wrap || !host || !playing) return;
        const bars = Array.from(wrap.children) as HTMLElement[];
        let raf = 0;
        let live = false;
        const tick = () => {
            raf = requestAnimationFrame(tick);
            const data = getSpectrum();
            if (!data) return;
            if (!live) {
                wrap.classList.add('hero-bars--live');
                live = true;
            }
            // Le frequenze utili stanno nei primi ~2/3 dei bin: le specchiamo dal centro verso i lati
            // Scala quasi logaritmica + guadagno sugli acuti, che sono naturalmente più deboli
            const usable = Math.floor(data.length * 0.75);
            const half = BAR_COUNT / 2;
            for (let i = 0; i < half; i++) {
                const t = i / half;
                const v = Math.min(1, (data[Math.floor(Math.pow(t, 1.7) * usable)] / 255) * (0.8 + t * 1.2));
                const h = `${Math.max(6, Math.pow(v, 2) * 100)}%`;
                bars[half - 1 - i].style.height = h;
                bars[half + i].style.height = h;
            }
            const bass = (data[0] + data[1] + data[2]) / (3 * 255);
            host.style.setProperty('--bass', (bass * bass).toFixed(3));
        };
        tick();
        return () => {
            cancelAnimationFrame(raf);
            wrap.classList.remove('hero-bars--live');
            bars.forEach((b) => (b.style.height = ''));
            host.style.setProperty('--bass', '0');
        };
    }, [playing, getSpectrum]);

    return (
        <div ref={wrapRef} className="hero-bars" aria-hidden="true">
            {Array.from({ length: BAR_COUNT }, (_, i) => (
                <i key={i} style={{ animationDelay: `${(i * 137) % 1000}ms`, ['--idle' as string]: `${20 + ((i * 53) % 70)}%` }} />
            ))}
        </div>
    );
}

// Luce che segue il mouse nell'hero
export function useSpotlight<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !window.matchMedia('(pointer: fine)').matches) return;
        const onMove = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            el.style.setProperty('--mx', `${e.clientX - r.left}px`);
            el.style.setProperty('--my', `${e.clientY - r.top}px`);
        };
        el.addEventListener('pointermove', onMove);
        return () => el.removeEventListener('pointermove', onMove);
    }, []);
    return ref;
}

// Fa entrare gli elementi .reveal quando arrivano nello schermo
// (anche quelli aggiunti dopo, es. le righe dei beat quando cambi filtro).
export function useReveal() {
    useEffect(() => {
        if (!('IntersectionObserver' in window) || !('MutationObserver' in window)) return;
        document.documentElement.classList.add('reveal-on');
        const io = new IntersectionObserver(
            (entries) =>
                entries.forEach((e) => {
                    if (e.isIntersecting) {
                        e.target.classList.add('is-in');
                        io.unobserve(e.target);
                    }
                }),
            { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
        );
        const scan = () => document.querySelectorAll<HTMLElement>('.reveal:not(.is-in)').forEach((el) => io.observe(el));
        scan();
        const mo = new MutationObserver(scan);
        mo.observe(document.body, { childList: true, subtree: true });
        return () => {
            io.disconnect();
            mo.disconnect();
            document.documentElement.classList.remove('reveal-on');
        };
    }, []);
}

// Striscia che scorre tra le sezioni
export function Marquee({ items }: { items: string[] }) {
    const row = (
        <span className="marquee__row">
            {items.map((t, i) => (
                <span key={i} className="marquee__item">
                    {t}
                    <span className="marquee__dot" />
                </span>
            ))}
        </span>
    );
    return (
        <div className="marquee" aria-hidden="true">
            <div className="marquee__track">
                {row}
                {row}
            </div>
        </div>
    );
}

// Scrive --bass (0-1) sull'elemento mentre suona un beat: lo usano le fiammette del player
export function useBass<T extends HTMLElement>() {
    const { getSpectrum, playing } = usePlayer();
    const ref = useRef<T>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || !playing) return;
        let raf = 0;
        const tick = () => {
            raf = requestAnimationFrame(tick);
            const data = getSpectrum();
            if (!data) return;
            const bass = (data[0] + data[1] + data[2]) / (3 * 255);
            el.style.setProperty('--bass', (bass * bass).toFixed(3));
        };
        tick();
        return () => {
            cancelAnimationFrame(raf);
            el.style.setProperty('--bass', '0');
        };
    }, [playing, getSpectrum]);
    return ref;
}

// Barra di avanzamento "miccia che brucia": la parte ascoltata resta come brace,
// sulla punta c'è un fuoco verde vero (particelle) che si alza di più sui bassi.
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; spark: boolean };

export function FireProgress({ progress, onSeek, className = '' }: { progress: number; onSeek?: (fraction: number) => void; className?: string }) {
    const { getSpectrum, playing } = usePlayer();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const progressRef = useRef(progress);
    const playingRef = useRef(playing);
    progressRef.current = Math.max(0, Math.min(1, progress || 0));
    playingRef.current = playing;

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let w = 0;
        let h = 0;
        const resize = () => {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(canvas);

        const particles: Particle[] = [];
        // brace: luminosità casuale per ogni pixel di miccia bruciata, rinnovata lentamente
        const embers = new Float32Array(400).map(() => Math.random());
        let raf = 0;
        let t = 0;

        const frame = () => {
            raf = requestAnimationFrame(frame);
            t++;
            const p = progressRef.current;
            const on = playingRef.current;
            const data = getSpectrum();
            const bass = data ? Math.pow((data[0] + data[1] + data[2]) / (3 * 255), 2) : 0;
            const pad = 6;
            const line = h - 7;
            const headX = pad + p * (w - pad * 2);

            ctx.clearRect(0, 0, w, h);

            // miccia ancora da bruciare
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = 'rgba(251,245,224,0.22)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(headX, line);
            ctx.lineTo(w - pad, line);
            ctx.stroke();
            ctx.setLineDash([]);

            // parte già bruciata: brace che pulsa, più calda vicino alla punta
            if (headX > pad) {
                const trail = ctx.createLinearGradient(pad, 0, headX, 0);
                trail.addColorStop(0, 'rgba(142,249,38,0.02)');
                trail.addColorStop(1, 'rgba(142,249,38,0.35)');
                ctx.fillStyle = trail;
                ctx.fillRect(pad, line - 5, headX - pad, 10);
                if (t % 4 === 0) for (let i = 0; i < 12; i++) embers[(Math.random() * embers.length) | 0] = Math.random();
                const step = 3;
                for (let x = pad; x < headX; x += step) {
                    const k = embers[((x / step) % embers.length) | 0];
                    const heat = Math.pow((x - pad) / Math.max(1, headX - pad), 3);
                    const a = 0.3 + heat * 0.6 + k * 0.3;
                    ctx.fillStyle = `rgba(${(60 + heat * 82) | 0},${(110 + heat * 139) | 0},${(20 + heat * 18) | 0},${a})`;
                    ctx.fillRect(x, line - 1.5, step - 0.5, 3);
                }
            }

            // nuove particelle: fuoco sulla punta + qualche fiammella sulla brace
            if (!still) {
                const rate = (on ? 2.2 : 0.8) + bass * 5;
                for (let i = 0; i < rate; i++) {
                    const spark = Math.random() < 0.08 + bass * 0.12;
                    particles.push({
                        x: headX + (Math.random() - 0.5) * 9,
                        y: line,
                        vx: (Math.random() - 0.5) * (spark ? 2.4 : 0.6),
                        vy: -(spark ? 1.4 + Math.random() * 1.8 : 0.45 + Math.random() * 0.75) * (1 + bass * 0.9),
                        life: 0,
                        max: spark ? 28 + Math.random() * 24 : 22 + Math.random() * 22,
                        size: spark ? 1 + Math.random() : 2 + Math.random() * 2.5 * (1 + bass * 0.7),
                        spark
                    });
                }
                if (on && headX > pad + 10 && Math.random() < 0.6) {
                    particles.push({
                        x: pad + Math.random() * (headX - pad),
                        y: line,
                        vx: 0,
                        vy: -0.3 - Math.random() * 0.4,
                        life: 0,
                        max: 12 + Math.random() * 10,
                        size: 1.5 + Math.random() * 2,
                        spark: false
                    });
                }
            }

            // disegno del fuoco in modalità additiva: dove si sovrappone diventa più chiaro
            ctx.globalCompositeOperation = 'lighter';
            for (let i = particles.length - 1; i >= 0; i--) {
                const q = particles[i];
                q.life++;
                q.x += q.vx + Math.sin((q.life + q.y) * 0.3) * 0.35 + (q.spark ? 0 : (headX - q.x) * 0.02);
                q.y += q.vy;
                q.vy *= q.spark ? 0.98 : 1.01;
                const k = q.life / q.max;
                if (k >= 1 || q.y < -10) {
                    particles.splice(i, 1);
                    continue;
                }
                if (q.spark) {
                    ctx.fillStyle = `rgba(228,255,194,${1 - k})`;
                    ctx.fillRect(q.x, q.y, q.size, q.size);
                } else {
                    // dal bianco-verde caldo al verde neon, poi sfuma nel nero
                    const r = q.size * (1 - k * 0.75);
                    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2);
                    const hot = 1 - k;
                    g.addColorStop(0, `rgba(${(142 + hot * hot * 90) | 0},${249},${(38 + hot * hot * 150) | 0},${0.32 * hot + 0.04})`);
                    g.addColorStop(1, 'rgba(142,249,38,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(q.x, q.y, r * 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            if (particles.length > 600) particles.splice(0, particles.length - 600);

            // punta incandescente
            const glow = ctx.createRadialGradient(headX, line, 0, headX, line, 10 + bass * 10);
            glow.addColorStop(0, 'rgba(240,255,220,0.9)');
            glow.addColorStop(0.3, 'rgba(142,249,38,0.45)');
            glow.addColorStop(1, 'rgba(142,249,38,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(headX, line, 10 + bass * 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over';
        };
        frame();
        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
        };
    }, [getSpectrum]);

    return (
        <canvas
            ref={canvasRef}
            className={`fire ${onSeek ? 'cursor-pointer' : ''} ${className}`}
            onClick={(e) => {
                if (!onSeek) return;
                const r = e.currentTarget.getBoundingClientRect();
                onSeek((e.clientX - r.left - 6) / (r.width - 12));
            }}
            role="slider"
            aria-label="Avanzamento"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
        />
    );
}

// Effetti legati allo scroll: barra di avanzamento, hero che si allontana, parallax,
// parole giganti che scorrono di lato e striscia che si inclina con la velocità.
// Tutto scritto come variabili CSS in un solo requestAnimationFrame.
export function ScrollFx() {
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const root = document.documentElement;
        const hero = document.getElementById('top');
        let items: HTMLElement[] = [];
        let scenes: HTMLElement[] = [];
        const collect = () => {
            items = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax],[data-drift]'));
            scenes = Array.from(document.querySelectorAll<HTMLElement>('.scene'));
        };
        root.classList.add('scene-fx');
        collect();
        const mo = new MutationObserver(collect);
        mo.observe(document.body, { childList: true, subtree: true });

        let raf = 0;
        let running = false;
        let lastY = window.scrollY;
        let vel = 0;
        const frame = () => {
            const y = window.scrollY;
            const vh = window.innerHeight;
            const max = root.scrollHeight - vh;
            root.style.setProperty('--sp', (max > 0 ? Math.min(1, y / max) : 0).toFixed(4));
            if (hero) hero.style.setProperty('--hp', Math.min(1, y / Math.max(1, hero.offsetHeight)).toFixed(3));
            vel += (y - lastY - vel) * 0.18;
            lastY = y;
            root.style.setProperty('--mv', Math.max(-1, Math.min(1, vel / 45)).toFixed(3));
            for (const el of items) {
                // misuro il genitore: lo spostamento dell'elemento non deve influire sul calcolo
                const box = (el.dataset.parallax ? el.parentElement : el) ?? el;
                const r = box.getBoundingClientRect();
                if (r.bottom < -300 || r.top > vh + 300) continue;
                const d = r.top + r.height / 2 - vh / 2;
                if (el.dataset.parallax) el.style.setProperty('--py', `${(d * -parseFloat(el.dataset.parallax)).toFixed(1)}px`);
                if (el.dataset.drift) el.style.setProperty('--dx', `${(d * parseFloat(el.dataset.drift)).toFixed(1)}px`);
            }
            // Transizione tra sezioni: la nuova entra come una scheda che si allarga a tutto schermo
            // (bordo neon, angoli arrotondati), quella che lasci si rimpicciolisce e si scurisce.
            for (const el of scenes) {
                const r = el.getBoundingClientRect();
                const e = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.75)));
                const l = Math.max(0, Math.min(1, (vh * 0.65 - r.bottom) / (vh * 0.65)));
                if ((r.bottom < -50 || r.top > vh + 50) && el.style.getPropertyValue('--l') === l.toFixed(3)) continue;
                const ease = 1 - Math.pow(1 - e, 3);
                el.style.setProperty('--e', ease.toFixed(3));
                el.style.setProperty('--l', l.toFixed(3));
                el.classList.toggle('scene--entering', e < 1);
                el.classList.toggle('scene--leaving', l > 0);
            }
            if (Math.abs(vel) > 0.05) raf = requestAnimationFrame(frame);
            else {
                running = false;
                root.style.setProperty('--mv', '0');
            }
        };
        const kick = () => {
            if (running) return;
            running = true;
            raf = requestAnimationFrame(frame);
        };
        frame();
        window.addEventListener('scroll', kick, { passive: true });
        window.addEventListener('resize', kick);
        return () => {
            cancelAnimationFrame(raf);
            mo.disconnect();
            root.classList.remove('scene-fx');
            window.removeEventListener('scroll', kick);
            window.removeEventListener('resize', kick);
        };
    }, []);
    return <div className="scroll-bar" aria-hidden="true" />;
}
