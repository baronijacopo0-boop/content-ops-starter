import mysql, { type Pool, type RowDataPacket, type ResultSetHeader } from 'mysql2/promise';
import { migrate } from './schema';

// Connessione MySQL condivisa. Configurata con DATABASE_URL
// (es. mysql://utente:password@127.0.0.1:3306/nome_db). Su Hostinger usa 127.0.0.1.
const g = globalThis as unknown as { __jsfPool?: Pool; __jsfReady?: Promise<void> };

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

function pool(): Pool {
    if (!g.__jsfPool) {
        if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL non configurato');
        g.__jsfPool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 5, charset: 'utf8mb4', timezone: 'Z', dateStrings: false });
    }
    return g.__jsfPool;
}

async function ready() {
    if (!g.__jsfReady) {
        g.__jsfReady = migrate(pool()).catch((e) => {
            g.__jsfReady = undefined;
            throw e;
        });
    }
    return g.__jsfReady;
}

export async function query<T = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T[]> {
    await ready();
    const [rows] = await pool().query<RowDataPacket[]>(sql, params);
    return rows as unknown as T[];
}

export async function exec(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
    await ready();
    const [res] = await pool().execute<ResultSetHeader>(sql, params as any[]);
    return res;
}

export async function one<T = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await query<T>(sql, params);
    return rows[0] ?? null;
}

// Transazione: tutte le query dentro fn usano la stessa connessione
export async function tx<T>(fn: (q: <R = RowDataPacket>(sql: string, params?: unknown[]) => Promise<R[]>) => Promise<T>): Promise<T> {
    await ready();
    const conn = await pool().getConnection();
    try {
        await conn.beginTransaction();
        const q = async <R,>(sql: string, params: unknown[] = []) => {
            const [rows] = await conn.query<RowDataPacket[]>(sql, params);
            return rows as unknown as R[];
        };
        const out = await fn(q);
        await conn.commit();
        return out;
    } catch (e) {
        await conn.rollback();
        throw e;
    } finally {
        conn.release();
    }
}

export const json = <T,>(v: unknown, fallback: T): T => {
    if (v == null) return fallback;
    if (typeof v === 'string') {
        try {
            return JSON.parse(v) as T;
        } catch {
            return fallback;
        }
    }
    return v as T;
};
