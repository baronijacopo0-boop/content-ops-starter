import { useMemo, useState, type FormEvent } from 'react';
import { genres } from '../data';
import { analyzeAudio, api, Card, Field, Notice, Toggle, useLoad } from './kit';

type AdminBeat = {
    slug: string; title: string; bpm: number; key: string; duration: number; tags: string[]; mood: string; artists: string[]; description: string;
    featured: boolean; status: 'active' | 'hidden' | 'sold'; exclusiveAvailable: boolean; preview: string; artwork: string | null; sort: number;
    files: Record<string, boolean>; buyable: string[]; plays: number; sales: number;
};

const empty: AdminBeat = {
    slug: '', title: '', bpm: 140, key: '', duration: 0, tags: [], mood: '', artists: [], description: '', featured: false, status: 'active',
    exclusiveAvailable: true, preview: '', artwork: null, sort: 0, files: {}, buyable: [], plays: 0, sales: 0
};
const slugify = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const statusLabel = { active: 'In vendita', hidden: 'Nascosto', sold: 'Venduto in esclusiva' };

// Invio con barra di avanzamento (i WAV e gli stems possono essere pesanti)
function upload(url: string, form: FormData, onProgress: (p: number) => void) {
    return new Promise<any>((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open('POST', url);
        x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
        x.onload = () => {
            let data: any = {};
            try {
                data = JSON.parse(x.responseText);
            } catch {
                /* vuoto */
            }
            if (x.status >= 200 && x.status < 300) resolve(data);
            else reject(new Error(data.error || `Errore ${x.status}`));
        };
        x.onerror = () => reject(new Error('Connessione interrotta'));
        x.send(form);
    });
}

function BeatForm({ beat, onDone }: { beat: AdminBeat | null; onDone: () => void }) {
    const isNew = !beat?.slug;
    const [b, setB] = useState<AdminBeat>(beat ?? empty);
    const [tags, setTags] = useState((beat?.tags ?? []).join(', '));
    const [artists, setArtists] = useState((beat?.artists ?? []).join(', '));
    const [files, setFiles] = useState<Record<string, File | null>>({});
    const [remove, setRemove] = useState<Record<string, boolean>>({});
    const [peaks, setPeaks] = useState<number[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState(0);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const set = <K extends keyof AdminBeat>(k: K, v: AdminBeat[K]) => setB((x) => ({ ...x, [k]: v }));

    const pickPreview = async (f: File | null) => {
        setFiles((x) => ({ ...x, preview: f }));
        setPeaks(null);
        if (!f) return;
        try {
            const a = await analyzeAudio(f);
            setPeaks(a.peaks);
            set('duration', a.duration);
        } catch {
            setMsg({ ok: false, text: 'Non riesco a leggere questo MP3: prova a riesportarlo.' });
        }
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        const fd = new FormData();
        if (!isNew) fd.append('originalSlug', beat!.slug);
        const fields: Record<string, string> = {
            slug: b.slug || slugify(b.title),
            title: b.title,
            bpm: String(b.bpm),
            key: b.key,
            duration: String(b.duration),
            tags,
            mood: b.mood,
            artists,
            description: b.description,
            featured: b.featured ? '1' : '0',
            status: b.status,
            exclusive_available: b.exclusiveAvailable ? '1' : '0',
            sort: String(b.sort)
        };
        Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
        if (peaks) fd.append('peaks', JSON.stringify(peaks));
        Object.entries(remove).forEach(([k, v]) => v && fd.append(`remove_${k}`, '1'));
        // i campi testuali prima dei file
        Object.entries(files).forEach(([k, f]) => f && fd.append(k, f));
        try {
            await upload('/api/admin/beats/', fd, setProgress);
            setMsg({ ok: true, text: 'Salvato.' });
            onDone();
        } catch (err) {
            setMsg({ ok: false, text: (err as Error).message });
        } finally {
            setBusy(false);
            setProgress(0);
        }
    };

    const fileRow = (k: string, label: string, accept: string, hint: string) => (
        <div className="flex flex-col gap-1 border border-cream/10 p-3">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-cream/70">{label}</span>
            {b.files[k] && !remove[k] && <span className="text-xs text-neon">✓ File caricato</span>}
            <input type="file" accept={accept} onChange={(e) => setFiles((x) => ({ ...x, [k]: e.target.files?.[0] ?? null }))} className="text-xs text-cream/70" />
            {b.files[k] && <Toggle checked={Boolean(remove[k])} onChange={(v) => setRemove((x) => ({ ...x, [k]: v }))} label="Rimuovi file" />}
            <small className="text-[11px] text-cream/45">{hint}</small>
        </div>
    );

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Titolo">
                    <input className="input" required value={b.title} onChange={(e) => set('title', e.target.value)} />
                </Field>
                <Field label="Slug (URL)" hint={`/beat/${b.slug || slugify(b.title) || '…'}/`}>
                    <input className="input" value={b.slug} placeholder={slugify(b.title)} onChange={(e) => set('slug', slugify(e.target.value))} />
                </Field>
                <Field label="BPM">
                    <input className="input" type="number" min={40} max={300} required value={b.bpm} onChange={(e) => set('bpm', Number(e.target.value))} />
                </Field>
                <Field label="Tonalità" hint="Es. C# min, G maj">
                    <input className="input" required value={b.key} onChange={(e) => set('key', e.target.value)} />
                </Field>
                <Field label="Generi" hint={`Il primo è lo stile principale. Stili del sito: ${genres.join(', ')}`}>
                    <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Trap, Hip Hop" />
                </Field>
                <Field label="Mood">
                    <input className="input" value={b.mood} onChange={(e) => set('mood', e.target.value)} />
                </Field>
                <Field label="Artisti di riferimento" hint="Separati da virgola (filtro “type beat”)">
                    <input className="input" value={artists} onChange={(e) => setArtists(e.target.value)} />
                </Field>
                <Field label="Ordine" hint="Numero più basso = più in alto">
                    <input className="input" type="number" value={b.sort} onChange={(e) => set('sort', Number(e.target.value))} />
                </Field>
                <Field label="Descrizione" wide>
                    <textarea className="input min-h-[90px]" value={b.description} onChange={(e) => set('description', e.target.value)} />
                </Field>
                <Field label="Stato">
                    <select className="input" value={b.status} onChange={(e) => set('status', e.target.value as AdminBeat['status'])}>
                        {Object.entries(statusLabel).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Field>
                <div className="flex flex-col justify-end gap-2">
                    <Toggle checked={b.featured} onChange={(v) => set('featured', v)} label="In evidenza" />
                    <Toggle checked={b.exclusiveAvailable} onChange={(v) => set('exclusiveAvailable', v)} label="Esclusiva disponibile" />
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1 border border-cream/10 p-3">
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-cream/70">Anteprima pubblica (MP3)</span>
                    {b.preview && <audio controls preload="none" src={b.preview} className="h-8 w-full" />}
                    <input type="file" accept=".mp3,audio/mpeg" onChange={(e) => pickPreview(e.target.files?.[0] ?? null)} className="text-xs text-cream/70" />
                    <small className="text-[11px] text-cream/45">
                        {peaks ? `Waveform calcolata · ${b.duration}s` : 'Versione con tag che chiunque può ascoltare. La waveform si calcola da qui.'}
                    </small>
                </div>
                <div className="flex flex-col gap-1 border border-cream/10 p-3">
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-cream/70">Artwork</span>
                    {b.artwork && !remove.artwork && <img src={b.artwork} alt="" className="h-20 w-20 object-cover" />}
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setFiles((x) => ({ ...x, artwork: e.target.files?.[0] ?? null }))} className="text-xs text-cream/70" />
                    {b.artwork && <Toggle checked={Boolean(remove.artwork)} onChange={(v) => setRemove((x) => ({ ...x, artwork: v }))} label="Rimuovi artwork" />}
                    <small className="text-[11px] text-cream/45">Quadrato, almeno 1000×1000, JPG/PNG/WebP, max 8 MB.</small>
                </div>
                {fileRow('mp3', 'Originale MP3 (privato)', '.mp3', 'File consegnato con la licenza MP3. Non è mai pubblico.')}
                {fileRow('wav', 'Originale WAV (privato)', '.wav', 'Licenze WAV e Multitraccia. Max 400 MB.')}
                {fileRow('stems', 'Stems (ZIP privato)', '.zip', 'Tutte le tracce separate in un unico .zip. Max 1,5 GB.')}
            </div>
            <p className="text-xs text-cream/55">
                Una licenza diventa acquistabile online solo quando tutti i file che consegna sono caricati. Altrimenti il sito propone il contatto diretto.
            </p>
            {busy && progress > 0 && (
                <div className="h-2 bg-cream/10">
                    <div className="h-full bg-neon transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
            )}
            <Notice msg={msg} />
            <div className="flex gap-3">
                <button className="btn-neon" disabled={busy}>
                    {busy ? `Salvataggio… ${Math.round(progress * 100)}%` : isNew ? 'Crea beat' : 'Salva modifiche'}
                </button>
                <button type="button" className="btn-ghost" onClick={onDone} disabled={busy}>
                    Chiudi
                </button>
            </div>
        </form>
    );
}

export function BeatsTab() {
    const { data, error, reload } = useLoad<AdminBeat[]>('/api/admin/beats/');
    const [editing, setEditing] = useState<AdminBeat | null | 'new'>(null);
    const [q, setQ] = useState('');
    const rows = useMemo(() => (data ?? []).filter((b) => !q || `${b.title} ${b.tags.join(' ')} ${b.mood}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
    const del = async (b: AdminBeat) => {
        if (!confirm(`Eliminare "${b.title}"? Se è già stato venduto verrà solo nascosto.`)) return;
        try {
            const r = await api(`/api/admin/beats/?slug=${encodeURIComponent(b.slug)}`, { method: 'DELETE' });
            if (r.hidden) alert('Il beat ha già degli ordini: l’ho nascosto dallo store invece di eliminarlo.');
            reload();
        } catch (e) {
            alert((e as Error).message);
        }
    };
    if (editing)
        return (
            <Card title={editing === 'new' ? 'Nuovo beat' : `Modifica · ${editing.title}`}>
                <BeatForm
                    beat={editing === 'new' ? null : editing}
                    onDone={() => {
                        setEditing(null);
                        reload();
                    }}
                />
            </Card>
        );
    return (
        <Card
            title={`Beat (${data?.length ?? '…'})`}
            actions={
                <div className="flex gap-2">
                    <input className="input !py-2" placeholder="Cerca" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca beat" />
                    <button className="btn-neon !py-2 text-xs" onClick={() => setEditing('new')}>
                        + Nuovo beat
                    </button>
                </div>
            }
        >
            {error && <p className="text-red-300">{error}</p>}
            <div className="overflow-x-auto">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Beat</th>
                            <th>BPM · Key</th>
                            <th>Stato</th>
                            <th>File originali</th>
                            <th>In vendita online</th>
                            <th>Ascolti</th>
                            <th>Vendite</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((b) => (
                            <tr key={b.slug}>
                                <td>
                                    <div className="flex items-center gap-3">
                                        {b.artwork ? <img src={b.artwork} alt="" className="h-9 w-9 object-cover" /> : <span className="h-9 w-9 bg-neon/15" />}
                                        <div>
                                            <p className="font-bold text-cream">
                                                {b.title} {b.featured && <span className="text-neon">★</span>}
                                            </p>
                                            <p className="text-xs text-cream/50">{b.tags.join(' · ')} · {b.mood}</p>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    {b.bpm} · {b.key}
                                </td>
                                <td>{statusLabel[b.status]}</td>
                                <td className="text-xs">
                                    {['mp3', 'wav', 'stems'].map((k) => (
                                        <span key={k} className={`mr-1.5 ${b.files[k] ? 'text-neon' : 'text-cream/30'}`}>
                                            {k.toUpperCase()}
                                        </span>
                                    ))}
                                </td>
                                <td className="text-xs">{b.buyable.length ? b.buyable.join(', ') : <span className="text-amber-200">solo contatto</span>}</td>
                                <td className="tabular-nums">{b.plays}</td>
                                <td className="tabular-nums">{b.sales}</td>
                                <td className="whitespace-nowrap text-right">
                                    <button className="chip !px-3" onClick={() => setEditing(b)}>
                                        Modifica
                                    </button>{' '}
                                    <button className="chip !px-3 hover:!border-red-400 hover:!text-red-300" onClick={() => del(b)}>
                                        Elimina
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
