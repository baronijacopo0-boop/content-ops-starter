import { useCallback, useEffect, useState, type ReactNode } from 'react';

export async function api<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
    const r = await fetch(url, {
        ...init,
        headers: init?.json !== undefined ? { 'Content-Type': 'application/json', ...(init?.headers || {}) } : init?.headers,
        body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body
    });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && !url.includes('/login')) {
        location.reload();
        throw new Error('Sessione scaduta');
    }
    if (!r.ok) throw new Error(data.error || `Errore ${r.status}`);
    return data as T;
}

export function useLoad<T>(url: string) {
    const [data, setData] = useState<T | null>(null);
    const [error, setError] = useState<string | null>(null);
    const reload = useCallback(() => {
        setError(null);
        api<T>(url)
            .then(setData)
            .catch((e) => setError(e.message));
    }, [url]);
    useEffect(reload, [reload]);
    return { data, error, reload };
}

export const euro = (c: number) => `€${(Number(c || 0) / 100).toFixed(2).replace('.', ',')}`;
export const dt = (d?: string | null) => (d ? new Date(d).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : '—');

export function Card({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
    return (
        <section className="border border-cream/10 bg-[#070e20] p-4 sm:p-5">
            {(title || actions) && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    {title && <h2 className="font-display text-lg font-bold uppercase text-cream">{title}</h2>}
                    {actions}
                </div>
            )}
            {children}
        </section>
    );
}

export function Field({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
    return (
        <label className={`field ${wide ? 'sm:col-span-2' : ''}`}>
            <span>{label}</span>
            {children}
            {hint && <small className="text-xs text-cream/50">{hint}</small>}
        </label>
    );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-cream/80">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#4c8dff]" />
            {label}
        </label>
    );
}

export function Notice({ msg }: { msg: { ok: boolean; text: string } | null }) {
    if (!msg) return null;
    return (
        <p role="status" className={`text-sm ${msg.ok ? 'text-neon' : 'text-red-300'}`}>
            {msg.text}
        </p>
    );
}

// Picchi della waveform e durata calcolati nel browser dall'anteprima scelta
export async function analyzeAudio(file: File, bars = 200) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    try {
        const buf = await ctx.decodeAudioData(await file.arrayBuffer());
        const ch = buf.getChannelData(0);
        const step = Math.floor(ch.length / bars);
        const peaks: number[] = [];
        for (let i = 0; i < bars; i++) {
            let max = 0;
            for (let j = i * step; j < (i + 1) * step; j += 16) max = Math.max(max, Math.abs(ch[j]));
            peaks.push(max);
        }
        const top = Math.max(...peaks) || 1;
        return { peaks: peaks.map((p) => Math.round((p / top) * 1000) / 1000), duration: Math.round(buf.duration) };
    } finally {
        ctx.close();
    }
}

export function Bars({ rows, label, value, format = (n: number) => String(n) }: { rows: any[]; label: string; value: string; format?: (n: number) => string }) {
    const max = Math.max(1, ...rows.map((r) => Number(r[value]) || 0));
    if (!rows.length) return <p className="text-sm text-cream/50">Ancora nessun dato.</p>;
    return (
        <ul className="flex flex-col gap-1.5">
            {rows.map((r, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
                    <span className="truncate text-cream/75">{r[label]}</span>
                    <span className="h-2 bg-cream/5">
                        <span className="block h-full bg-neon" style={{ width: `${((Number(r[value]) || 0) / max) * 100}%` }} />
                    </span>
                    <span className="tabular-nums text-cream">{format(Number(r[value]) || 0)}</span>
                </li>
            ))}
        </ul>
    );
}
