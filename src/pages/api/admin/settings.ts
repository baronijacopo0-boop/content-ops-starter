import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../server/auth';
import { exec, json, query } from '../../../server/db';
import { fail } from '../../../server/http';
import { homeDefaults } from '../../../producer/home';
import { legalDefaults } from '../../../producer/legal';

const defaults: Record<string, Record<string, unknown>> = { home: homeDefaults, legal: legalDefaults };

// Contenuti modificabili: testi della homepage e dati legali
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!requireAdmin(req, res)) return;
    try {
        if (req.method === 'GET') {
            const rows = await query<{ k: string; v: unknown }>('SELECT * FROM settings');
            const out: Record<string, unknown> = {};
            for (const k of Object.keys(defaults)) out[k] = { ...defaults[k], ...json(rows.find((r) => r.k === k)?.v, {}) };
            return res.json(out);
        }
        if (req.method !== 'PUT') return res.status(405).end();
        const { key, value } = req.body || {};
        const def = defaults[key];
        if (!def || typeof value !== 'object' || !value) return res.status(400).json({ error: 'Impostazione non valida' });
        // Solo i campi previsti, con il tipo previsto
        const clean: Record<string, unknown> = {};
        for (const [k, d] of Object.entries(def)) {
            const v = (value as Record<string, unknown>)[k];
            if (typeof d === 'boolean') clean[k] = Boolean(v);
            else if (typeof d === 'string') clean[k] = String(v ?? '').slice(0, 4000);
            // Le immagini possono puntare solo a file caricati nel sito o a indirizzi https
            if (k.endsWith('Image') && clean[k] && !/^(\/media\/[\w./-]+|https:\/\/[^\s"'()]+)$/.test(String(clean[k]))) clean[k] = '';
        }
        if (key === 'legal') clean.updatedAt = new Date().toLocaleDateString('it-IT');
        await exec('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [key, JSON.stringify(clean)]);
        res.json({ ok: true, value: clean });
    } catch (e) {
        fail(res, e, 'admin/settings');
    }
}
