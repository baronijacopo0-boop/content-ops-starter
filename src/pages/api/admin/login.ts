import type { NextApiRequest, NextApiResponse } from 'next';
import { adminConfigured, checkCredentials, clearSession, clientIp, loginAllowed, loginFailed, sameOrigin, setSession } from '../../../server/auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'DELETE') {
        clearSession(res);
        return res.json({ ok: true });
    }
    if (req.method !== 'POST') return res.status(405).end();
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Origine non valida' });
    if (!adminConfigured()) return res.status(503).json({ error: 'Pannello non configurato: imposta ADMIN_EMAIL, ADMIN_PASSWORD_HASH e SESSION_SECRET.' });
    const ip = clientIp(req);
    if (!loginAllowed(ip)) return res.status(429).json({ error: 'Troppi tentativi: riprova tra 15 minuti.' });
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !checkCredentials(email, password)) {
        loginFailed(ip);
        return res.status(401).json({ error: 'Email o password non corretti.' });
    }
    setSession(res);
    res.json({ ok: true });
}
