import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import type { NextApiRequest, NextApiResponse } from 'next';

// Accesso admin: un solo account definito da variabili d'ambiente.
//   ADMIN_EMAIL, ADMIN_PASSWORD_HASH (generato con `node scripts/hash-password.mjs`), SESSION_SECRET (≥32 caratteri casuali)
// La sessione è un cookie httpOnly, Secure, SameSite=Strict firmato HMAC-SHA256, valido 12 ore.
const COOKIE = 'jsf_admin';
const TTL = 12 * 3600;

const secret = () => {
    const s = process.env.SESSION_SECRET;
    if (!s || s.length < 32) throw new Error('SESSION_SECRET mancante o troppo corto');
    return s;
};
const sign = (payload: string) => crypto.createHmac('sha256', secret()).update(payload).digest('base64url');

export function hashPassword(password: string) {
    const salt = crypto.randomBytes(16);
    const key = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    return `scrypt:${salt.toString('base64url')}:${key.toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string) {
    // formato scrypt:sale:chiave (senza $, che i file .env interpretano come variabili)
    const [algo, salt, key] = stored.trim().replace(/^['"]|['"]$/g, '').split(/[:$]/);
    if (algo !== 'scrypt' || !salt || !key) return false;
    const expected = Buffer.from(key, 'base64url');
    const got = crypto.scryptSync(password, Buffer.from(salt, 'base64url'), expected.length, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(expected, got);
}

const safeEqual = (a: string, b: string) => {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Limite tentativi di login per IP (in memoria: 8 tentativi ogni 15 minuti)
const attempts = new Map<string, { n: number; until: number }>();
export function loginAllowed(ip: string) {
    const a = attempts.get(ip);
    return !a || a.until < Date.now() || a.n < 8;
}
export function loginFailed(ip: string) {
    const a = attempts.get(ip);
    if (!a || a.until < Date.now()) attempts.set(ip, { n: 1, until: Date.now() + 15 * 60_000 });
    else a.n++;
}

export const adminConfigured = () => Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH && (process.env.SESSION_SECRET?.length ?? 0) >= 32);

export function checkCredentials(email: string, password: string) {
    if (!adminConfigured()) return false;
    const okEmail = safeEqual(email.trim().toLowerCase(), process.env.ADMIN_EMAIL!.trim().toLowerCase());
    const okPass = verifyPassword(password, process.env.ADMIN_PASSWORD_HASH!);
    return okEmail && okPass;
}

const secure = () => process.env.NODE_ENV === 'production';

export function setSession(res: ServerResponse) {
    const exp = Math.floor(Date.now() / 1000) + TTL;
    const payload = `admin.${exp}`;
    res.setHeader(
        'Set-Cookie',
        `${COOKIE}=${payload}.${sign(payload)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${TTL}${secure() ? '; Secure' : ''}`
    );
}
export function clearSession(res: ServerResponse) {
    res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure() ? '; Secure' : ''}`);
}

const readCookie = (req: IncomingMessage, name: string) =>
    (req.headers.cookie || '')
        .split(';')
        .map((c) => c.trim().split('='))
        .find(([k]) => k === name)?.[1];

export function isAdmin(req: IncomingMessage) {
    if (!adminConfigured()) return false;
    const raw = readCookie(req, COOKIE);
    if (!raw) return false;
    const i = raw.lastIndexOf('.');
    const payload = raw.slice(0, i);
    const sig = raw.slice(i + 1);
    if (!payload || !sig || !safeEqual(sign(payload), sig)) return false;
    const exp = Number(payload.split('.')[1]);
    return exp > Date.now() / 1000;
}

// Le richieste che modificano dati devono arrivare dal sito stesso (protezione CSRF in aggiunta a SameSite=Strict)
export function sameOrigin(req: IncomingMessage) {
    const origin = req.headers.origin;
    if (!origin) return req.method === 'GET';
    try {
        return new URL(origin).host === req.headers.host;
    } catch {
        return false;
    }
}

export function requireAdmin(req: NextApiRequest, res: NextApiResponse) {
    if (!isAdmin(req)) {
        res.status(401).json({ error: 'Accesso richiesto' });
        return false;
    }
    if (req.method !== 'GET' && !sameOrigin(req)) {
        res.status(403).json({ error: 'Origine non valida' });
        return false;
    }
    res.setHeader('Cache-Control', 'no-store');
    return true;
}

export const clientIp = (req: IncomingMessage) =>
    (String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '').trim();
