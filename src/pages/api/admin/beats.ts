import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { getLicenses, buyableLicenses } from '../../../server/catalog';
import { exec, json, one, query } from '../../../server/db';
import { fail } from '../../../server/http';
import { removeFile, mediaPath } from '../../../server/storage';
import { parseMultipart, type Uploaded } from '../../../server/upload';
import fs from 'fs';

export const config = { api: { bodyParser: false } };

const rules = {
    preview: { area: 'media' as const, folder: 'previews', exts: ['.mp3'], maxMb: 30 },
    artwork: { area: 'media' as const, folder: 'artwork', exts: ['.jpg', '.jpeg', '.png', '.webp'], maxMb: 8 },
    mp3: { area: 'private' as const, folder: 'originals', exts: ['.mp3'], maxMb: 60 },
    wav: { area: 'private' as const, folder: 'originals', exts: ['.wav'], maxMb: 400 },
    stems: { area: 'private' as const, folder: 'originals', exts: ['.zip'], maxMb: 1500 }
};

const list = (s?: string) =>
    (s || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 12);
const mediaRel = (url?: string | null) => (url && url.startsWith('/media/') ? url.slice('/media/'.length) : null);

type Row = { id: number; slug: string; preview_url: string; artwork_url: string | null; files: unknown; status: string };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        if (req.method === 'GET') {
            const licenses = await getLicenses();
            const rows = await query<any>(
                `SELECT b.*, (SELECT COALESCE(SUM(plays),0) FROM play_stats p WHERE p.beat_slug = b.slug) AS plays,
                 (SELECT COUNT(*) FROM order_items i JOIN orders o ON o.id = i.order_id WHERE i.beat_slug = b.slug AND o.status = 'paid') AS sales
                 FROM beats b ORDER BY b.sort, b.created_at DESC`
            );
            return res.json(
                rows.map((r) => {
                    const files = json<Record<string, string>>(r.files, {});
                    return {
                        slug: r.slug,
                        title: r.title,
                        bpm: r.bpm,
                        key: r.music_key,
                        duration: r.duration,
                        tags: json(r.tags, []),
                        mood: r.mood,
                        artists: json(r.artists, []),
                        description: r.description ?? '',
                        featured: Boolean(r.featured),
                        status: r.status,
                        exclusiveAvailable: Boolean(r.exclusive_available),
                        preview: r.preview_url,
                        artwork: r.artwork_url,
                        sort: r.sort,
                        files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Boolean(v)])),
                        buyable: buyableLicenses(files, licenses),
                        plays: Number(r.plays),
                        sales: Number(r.sales),
                        createdAt: r.created_at
                    };
                })
            );
        }

        if (req.method === 'DELETE') {
            const slug = String(req.query.slug || '');
            const b = await one<Row>('SELECT * FROM beats WHERE slug = ?', [slug]);
            if (!b) return res.status(404).json({ error: 'Beat non trovato' });
            const sold = await one<{ n: number }>('SELECT COUNT(*) AS n FROM order_items WHERE beat_slug = ?', [slug]);
            if (sold && Number(sold.n) > 0) {
                // Chi ha comprato deve poter riscaricare: il beat viene solo nascosto
                await exec("UPDATE beats SET status = 'hidden' WHERE slug = ?", [slug]);
                return res.json({ ok: true, hidden: true });
            }
            for (const rel of Object.values(json<Record<string, string>>(b.files, {}))) removeFile('private', rel);
            removeFile('media', mediaRel(b.preview_url));
            removeFile('media', mediaRel(b.artwork_url));
            await exec('DELETE FROM beats WHERE slug = ?', [slug]);
            return res.json({ ok: true, deleted: true });
        }

        if (req.method !== 'POST') return res.status(405).end();
        let parsed: { fields: Record<string, string>; files: Record<string, Uploaded> };
        try {
            parsed = await parseMultipart(req, rules);
        } catch (e) {
            return res.status(400).json({ error: (e as Error).message });
        }
        const { fields: f, files } = parsed;
        const cleanup = () => Object.values(files).forEach((u) => removeFile(u.area, u.rel));
        const original = f.originalSlug ? await one<Row>('SELECT * FROM beats WHERE slug = ?', [f.originalSlug]) : null;
        if (f.originalSlug && !original) {
            cleanup();
            return res.status(404).json({ error: 'Beat non trovato' });
        }
        const slug = (f.slug || '').trim().toLowerCase();
        const title = (f.title || '').trim();
        const bpm = Number(f.bpm);
        const errors: string[] = [];
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) errors.push('Slug non valido (solo lettere minuscole, numeri e trattini).');
        if (!title || title.length > 120) errors.push('Titolo obbligatorio.');
        if (!Number.isInteger(bpm) || bpm < 40 || bpm > 300) errors.push('BPM tra 40 e 300.');
        if (!f.key?.trim()) errors.push('Tonalità obbligatoria.');
        if (!['active', 'hidden', 'sold'].includes(f.status)) errors.push('Stato non valido.');
        if (!original && !files.preview) errors.push('Carica l’anteprima MP3.');
        if (slug !== original?.slug && (await one('SELECT id FROM beats WHERE slug = ?', [slug]))) errors.push('Esiste già un beat con questo slug.');
        if (original && slug !== original.slug) {
            const sold = await one<{ n: number }>('SELECT COUNT(*) AS n FROM order_items WHERE beat_slug = ?', [original.slug]);
            if (sold && Number(sold.n) > 0) errors.push('Questo beat è già stato venduto: lo slug non si può più cambiare (i link di download lo usano).');
        }
        let peaks: number[] | null = null;
        if (f.peaks) {
            try {
                const p = JSON.parse(f.peaks);
                if (Array.isArray(p) && p.length >= 20 && p.length <= 2000 && p.every((x) => typeof x === 'number' && x >= 0 && x <= 1)) peaks = p.map((x) => Math.round(x * 1000) / 1000);
            } catch {
                /* ignorata */
            }
        }
        if (files.preview && !peaks) errors.push('Waveform non calcolata: ricarica l’anteprima dal pannello.');
        if (errors.length) {
            cleanup();
            return res.status(400).json({ error: errors.join(' ') });
        }

        const prevFiles = json<Record<string, string>>(original?.files, {});
        const newFiles = { ...prevFiles };
        for (const k of ['mp3', 'wav', 'stems'] as const) {
            if (files[k]) {
                removeFile('private', prevFiles[k]);
                newFiles[k] = files[k].rel;
            } else if (f[`remove_${k}`] === '1') {
                removeFile('private', prevFiles[k]);
                delete newFiles[k];
            }
        }
        let preview = original?.preview_url ?? '';
        if (files.preview) {
            removeFile('media', mediaRel(original?.preview_url));
            preview = `/media/${files.preview.rel}`;
        }
        let artwork = original?.artwork_url ?? null;
        if (files.artwork) {
            removeFile('media', mediaRel(original?.artwork_url));
            artwork = `/media/${files.artwork.rel}`;
        } else if (f.remove_artwork === '1') {
            removeFile('media', mediaRel(original?.artwork_url));
            artwork = null;
        }
        if (preview.startsWith('/media/') && !fs.existsSync(mediaPath(mediaRel(preview)!))) preview = original?.preview_url ?? preview;

        const values = {
            slug,
            title,
            bpm,
            music_key: f.key.trim().slice(0, 20),
            duration: Math.max(0, Math.min(3600, Math.round(Number(f.duration) || 0))),
            tags: JSON.stringify(list(f.tags)),
            mood: (f.mood || '').trim().slice(0, 60),
            artists: JSON.stringify(list(f.artists)),
            description: (f.description || '').trim().slice(0, 2000) || null,
            featured: f.featured === '1' ? 1 : 0,
            status: f.status,
            exclusive_available: f.exclusive_available === '1' ? 1 : 0,
            preview_url: preview,
            artwork_url: artwork,
            files: JSON.stringify(newFiles),
            sort: Math.round(Number(f.sort) || 0)
        };
        if (original) {
            const sets = Object.keys(values).map((k) => `${k} = ?`);
            const params: unknown[] = Object.values(values);
            if (peaks) {
                sets.push('peaks = ?');
                params.push(JSON.stringify(peaks));
            }
            await exec(`UPDATE beats SET ${sets.join(', ')} WHERE id = ?`, [...params, original.id]);
            if (slug !== original.slug) await exec('UPDATE play_stats SET beat_slug = ? WHERE beat_slug = ?', [slug, original.slug]);
        } else {
            await exec(`INSERT INTO beats (${Object.keys(values).join(',')}, peaks) VALUES (${Object.keys(values).map(() => '?').join(',')}, ?)`, [...Object.values(values), JSON.stringify(peaks)]);
        }
        res.json({ ok: true, slug });
    } catch (e) {
        fail(res, e, 'admin/beats');
    }
}
