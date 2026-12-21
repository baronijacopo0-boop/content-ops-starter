import type { Catalog } from '../producer/data';
import { getCatalog } from './catalog';

// Catalogo per le pagine interne (il player e il carrello ne hanno bisogno), con ripiego senza database
export async function catalogProps(): Promise<Catalog> {
    try {
        return await getCatalog();
    } catch (e) {
        console.error('[catalogo]', e);
        const data = await import('../producer/data');
        return { beats: data.beats.map((b) => ({ ...b, buyable: [], exclusiveAvailable: true, artists: [] })), licenses: data.licenses, releases: [], live: false };
    }
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
    try {
        const { one, json, dbConfigured } = await import('./db');
        if (!dbConfigured()) return fallback;
        const row = await one<{ v: unknown }>('SELECT v FROM settings WHERE k = ?', [key]);
        return row ? { ...fallback, ...json<T>(row.v, fallback) } : fallback;
    } catch {
        return fallback;
    }
}
