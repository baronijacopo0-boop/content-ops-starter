import type { Beat } from './data';

export const beatPath = (slug: string) => `/beat/${slug}/`;

// Beat simili: stesso stile, mood, tempo vicino (anche half/double time), tonalità e artisti di riferimento
export function similarBeats(beat: Beat, all: Beat[], n = 4) {
    const near = (a: number, b: number) => Math.abs(a - b) <= 8 || Math.abs(a * 2 - b) <= 8 || Math.abs(a - b * 2) <= 8;
    return all
        .filter((b) => b.slug !== beat.slug)
        .map((b) => {
            let s = 0;
            if (b.tags[0] === beat.tags[0]) s += 3;
            s += b.tags.filter((t) => beat.tags.includes(t)).length;
            if (b.mood && b.mood === beat.mood) s += 2;
            if (near(b.bpm, beat.bpm)) s += 2;
            if (b.key === beat.key) s += 1;
            s += 2 * (b.artists ?? []).filter((a) => (beat.artists ?? []).includes(a)).length;
            return { b, s };
        })
        .sort((x, y) => y.s - x.s)
        .slice(0, n)
        .map((x) => x.b);
}

// Ordine per data di caricamento (i più nuovi prima); a parità resta l'ordine del catalogo
export const byNewest = (list: Beat[]) =>
    list
        .map((b, i) => ({ b, i }))
        .sort((x, y) => (y.b.createdAt ?? '').localeCompare(x.b.createdAt ?? '') || x.i - y.i)
        .map((x) => x.b);

// Ordine per ascolti reali registrati dal sito
export const byPlays = (list: Beat[]) => [...list].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));

export const uniq = (xs: string[]) => Array.from(new Set(xs.filter(Boolean))).sort((a, b) => a.localeCompare(b, 'it'));

// "Nuovo" = caricato negli ultimi 30 giorni, escluso il catalogo iniziale (tutti con la stessa data di primo avvio)
export function newSlugs(list: Beat[], now = Date.now()) {
    const dates = list.map((b) => b.createdAt).filter(Boolean) as string[];
    if (!dates.length) return new Set<string>();
    const first = dates.reduce((a, b) => (a < b ? a : b)).slice(0, 10);
    return new Set(
        list
            .filter((b) => b.createdAt && b.createdAt.slice(0, 10) !== first && now - new Date(b.createdAt).getTime() < 30 * 864e5)
            .map((b) => b.slug)
    );
}
