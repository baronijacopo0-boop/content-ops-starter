import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { exec, json, one, query } from '../../../server/db';
import { fail } from '../../../server/http';
import { removeFile } from '../../../server/storage';
import { parseMultipart } from '../../../server/upload';

export const config = { api: { bodyParser: false } };
const KINDS = ['ep', 'single', 'instrumental', 'collab', 'produced', 'video', 'upcoming'];
const LINK_KEYS = ['spotify', 'apple', 'youtube', 'amazon', 'deezer', 'soundcloud', 'tidal', 'instagram'];
const mediaRel = (url?: string | null) => (url && url.startsWith('/media/') ? url.slice('/media/'.length) : null);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        if (req.method === 'GET') {
            const rows = await query<any>('SELECT * FROM releases ORDER BY sort, release_date DESC');
            return res.json(
                rows.map((r) => ({
                    ...r,
                    release_date: r.release_date ? new Date(r.release_date).toISOString().slice(0, 10) : '',
                    tracklist: json(r.tracklist, []),
                    links: json(r.links, {}),
                    published: Boolean(r.published)
                }))
            );
        }
        if (req.method === 'DELETE') {
            const r = await one<any>('SELECT * FROM releases WHERE slug = ?', [String(req.query.slug || '')]);
            if (r) {
                removeFile('media', mediaRel(r.cover_url));
                await exec('DELETE FROM releases WHERE id = ?', [r.id]);
            }
            return res.json({ ok: true });
        }
        if (req.method !== 'POST') return res.status(405).end();
        let parsed;
        try {
            parsed = await parseMultipart(req, { cover: { area: 'media', folder: 'covers', exts: ['.jpg', '.jpeg', '.png', '.webp'], maxMb: 8 } });
        } catch (e) {
            return res.status(400).json({ error: (e as Error).message });
        }
        const { fields: f, files } = parsed;
        const slug = (f.slug || '').trim().toLowerCase();
        const err = (m: string) => {
            if (files.cover) removeFile('media', files.cover.rel);
            return res.status(400).json({ error: m });
        };
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return err('Slug non valido');
        if (!f.title?.trim()) return err('Titolo obbligatorio');
        if (!KINDS.includes(f.kind)) return err('Tipo non valido');
        const date = f.release_date ? f.release_date : null;
        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return err('Data non valida');
        const tracklist = (f.tracklist || '')
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 60)
            .map((l) => {
                const [title, feat, duration] = l.split('|').map((x) => x.trim());
                return { title, ...(feat ? { feat } : {}), ...(duration ? { duration } : {}) };
            });
        const links: Record<string, string> = {};
        for (const k of LINK_KEYS) {
            const v = (f[`link_${k}`] || '').trim();
            if (v) {
                if (!/^https:\/\/[^\s]+$/.test(v)) return err(`Link ${k} non valido (deve iniziare con https://)`);
                links[k] = v.slice(0, 255);
            }
        }
        const video = (f.video_url || '').trim();
        if (video && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(video)) return err('Il videoclip deve essere un link YouTube');
        const original = f.originalSlug ? await one<any>('SELECT * FROM releases WHERE slug = ?', [f.originalSlug]) : null;
        if (slug !== original?.slug && (await one('SELECT id FROM releases WHERE slug = ?', [slug]))) return err('Slug già usato');
        let cover = original?.cover_url ?? null;
        if (files.cover) {
            removeFile('media', mediaRel(cover));
            cover = `/media/${files.cover.rel}`;
        } else if (f.remove_cover === '1') {
            removeFile('media', mediaRel(cover));
            cover = null;
        }
        const v = [
            slug,
            f.title.trim().slice(0, 160),
            f.kind,
            (f.artists || '').trim().slice(0, 255),
            cover,
            (f.description || '').trim().slice(0, 4000) || null,
            date,
            JSON.stringify(tracklist),
            (f.credits || '').trim().slice(0, 4000) || null,
            JSON.stringify(links),
            video || null,
            f.published === '1' ? 1 : 0,
            Math.round(Number(f.sort) || 0)
        ];
        if (original)
            await exec(
                'UPDATE releases SET slug=?, title=?, kind=?, artists=?, cover_url=?, description=?, release_date=?, tracklist=?, credits=?, links=?, video_url=?, published=?, sort=? WHERE id=?',
                [...v, original.id]
            );
        else await exec('INSERT INTO releases (slug,title,kind,artists,cover_url,description,release_date,tracklist,credits,links,video_url,published,sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', v);
        res.json({ ok: true });
    } catch (e) {
        fail(res, e, 'admin/releases');
    }
}
