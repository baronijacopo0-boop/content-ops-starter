import type { NextApiRequest, NextApiResponse } from 'next';
import { clientIp } from './auth';

// Limite semplice di richieste per IP (in memoria, per singolo processo)
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: NextApiRequest, res: NextApiResponse, key: string, max: number, windowMs: number) {
    const id = `${key}:${clientIp(req)}`;
    const now = Date.now();
    const b = buckets.get(id);
    if (!b || b.reset < now) buckets.set(id, { n: 1, reset: now + windowMs });
    else if (++b.n > max) {
        res.status(429).json({ error: 'Troppe richieste, riprova tra poco.' });
        return false;
    }
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
}

export function allow(req: NextApiRequest, res: NextApiResponse, methods: string[]) {
    if (!methods.includes(req.method || '')) {
        res.setHeader('Allow', methods.join(', '));
        res.status(405).json({ error: 'Metodo non consentito' });
        return false;
    }
    return true;
}

export const isEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

export function fail(res: NextApiResponse, e: unknown, where: string) {
    console.error(`[${where}]`, e);
    res.status(500).json({ error: 'Errore del server, riprova o scrivimi direttamente.' });
}
