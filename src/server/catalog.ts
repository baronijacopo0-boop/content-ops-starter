import fs from 'fs';
import path from 'path';
import type { Beat, Catalog, License, Release } from '../producer/data';
import { beats as seedBeats, licenses as seedLicenses } from '../producer/data';
import { dbConfigured, json, query } from './db';
import { privatePath } from './storage';
import { homeDefaults, type HomeSettings } from '../producer/home';
import { stripeConfigured } from './stripe';

export type { Catalog };

type BeatRow = {
    slug: string; title: string; bpm: number; music_key: string; duration: number; tags: unknown; mood: string; artists: unknown;
    description: string | null; featured: number; status: string; exclusive_available: number; preview_url: string; artwork_url: string | null;
    peaks: unknown; files: unknown; created_at: Date; plays: number | null;
};
export type LicenseRow = {
    id: string; name: string; price_cents: number | null; files_desc: string; perks: unknown; deliver: unknown; tagged: number;
    terms: string | null; highlight: number; active: number; sort: number;
};

export const toLicense = (r: LicenseRow): License => ({
    id: r.id,
    name: r.name,
    price: r.price_cents === null ? null : r.price_cents / 100,
    files: r.files_desc,
    perks: json<string[]>(r.perks, []),
    highlight: Boolean(r.highlight),
    deliver: json<string[]>(r.deliver, []),
    tagged: Boolean(r.tagged),
    terms: r.terms
});

// Un formato è vendibile solo se il file originale esiste davvero nello storage privato
export const fileExists = (rel?: string) => Boolean(rel) && fs.existsSync(privatePath(rel as string));

// Senza Stripe configurato non si vende online: il sito propone il contatto diretto
export function buyableLicenses(files: Record<string, string>, licenses: License[]) {
    if (!stripeConfigured()) return [];
    return licenses
        .filter((l) => l.price !== null && (l.deliver?.length ?? 0) > 0 && l.deliver!.every((k) => fileExists(files[k])))
        .map((l) => l.id);
}

export async function getLicenses(includeInactive = false): Promise<License[]> {
    const rows = await query<LicenseRow>(`SELECT * FROM licenses ${includeInactive ? '' : 'WHERE active = 1'} ORDER BY sort, id`);
    return rows.map(toLicense);
}

export function rowToBeat(r: BeatRow, licenses: License[]): Beat {
    const files = json<Record<string, string>>(r.files, {});
    const minPrice = Math.min(...licenses.filter((l) => l.price !== null).map((l) => l.price as number));
    return {
        slug: r.slug,
        title: r.title,
        bpm: r.bpm,
        key: r.music_key,
        duration: r.duration,
        tags: json<string[]>(r.tags, []),
        mood: r.mood,
        artists: json<string[]>(r.artists, []),
        description: r.description,
        featured: Boolean(r.featured),
        src: r.preview_url,
        artwork: r.artwork_url,
        peaks: json<number[]>(r.peaks, []),
        priceFrom: isFinite(minPrice) ? minPrice : 0,
        plays: Number(r.plays ?? 0),
        createdAt: new Date(r.created_at).toISOString(),
        buyable: r.status === 'active' ? buyableLicenses(files, licenses) : [],
        exclusiveAvailable: r.status === 'active' && Boolean(r.exclusive_available)
    };
}

const BEAT_SELECT = `SELECT b.*, (SELECT COALESCE(SUM(p.plays),0) FROM play_stats p WHERE p.beat_slug = b.slug) AS plays FROM beats b`;

export async function getCatalog(): Promise<Catalog> {
    if (!dbConfigured()) {
        // Senza database il sito resta un catalogo da ascoltare (acquisto solo via contatto)
        return { beats: seedBeats.map((b) => ({ ...b, buyable: [], exclusiveAvailable: true, artists: [] })), licenses: seedLicenses, releases: [], live: false };
    }
    const licenses = await getLicenses();
    const rows = await query<BeatRow>(`${BEAT_SELECT} WHERE b.status = 'active' ORDER BY b.sort, b.created_at DESC`);
    const releases = await getReleases(true);
    const homeRow = await query<{ v: unknown }>("SELECT v FROM settings WHERE k = 'home'");
    const home = { ...homeDefaults, ...json<Partial<HomeSettings>>(homeRow[0]?.v, {}) };
    return { beats: rows.map((r) => rowToBeat(r, licenses)), licenses, releases, live: true, home };
}

export async function getBeat(slug: string, includeHidden = false) {
    const licenses = await getLicenses();
    const rows = await query<BeatRow>(`${BEAT_SELECT} WHERE b.slug = ? ${includeHidden ? '' : "AND b.status = 'active'"}`, [slug]);
    return rows[0] ? { beat: rowToBeat(rows[0], licenses), files: json<Record<string, string>>(rows[0].files, {}), status: rows[0].status } : null;
}

type ReleaseRow = {
    slug: string; title: string; kind: Release['kind']; artists: string; cover_url: string | null; description: string | null;
    release_date: Date | null; tracklist: unknown; credits: string | null; links: unknown; video_url: string | null; published: number;
};
export const toRelease = (r: ReleaseRow): Release => ({
    slug: r.slug,
    title: r.title,
    kind: r.kind,
    artists: r.artists,
    cover: r.cover_url,
    description: r.description,
    releaseDate: r.release_date ? new Date(r.release_date).toISOString().slice(0, 10) : null,
    tracklist: json(r.tracklist, []),
    credits: r.credits,
    links: json(r.links, {}),
    videoUrl: r.video_url
});

export async function getReleases(onlyPublished: boolean) {
    const rows = await query<ReleaseRow>(
        `SELECT * FROM releases ${onlyPublished ? 'WHERE published = 1' : ''} ORDER BY (release_date IS NULL) DESC, release_date DESC, sort`
    );
    return rows.map(toRelease);
}

export const publicDir = path.join(process.cwd(), 'public');
