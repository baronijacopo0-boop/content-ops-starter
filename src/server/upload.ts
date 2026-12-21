import Busboy from 'busboy';
import fs from 'fs';
import path from 'path';
import type { NextApiRequest } from 'next';
import { mediaPath, privatePath, randomId } from './storage';

export type Uploaded = { rel: string; area: 'private' | 'media'; name: string; size: number; mime: string };

// Regole per ogni campo file accettato dal pannello
export type FileRule = { area: 'private' | 'media'; folder: string; exts: string[]; maxMb: number };

const clean = (name: string) =>
    name
        .normalize('NFKD')
        .replace(/[^\w.\-]+/g, '-')
        .replace(/-+/g, '-')
        .slice(-60);

// Legge un form multipart scrivendo i file direttamente su disco (niente file enormi in memoria)
export function parseMultipart(req: NextApiRequest, rules: Record<string, FileRule>) {
    return new Promise<{ fields: Record<string, string>; files: Record<string, Uploaded> }>((resolve, reject) => {
        const fields: Record<string, string> = {};
        const files: Record<string, Uploaded> = {};
        const pending: Promise<void>[] = [];
        let failed: Error | null = null;
        const bb = Busboy({ headers: req.headers, limits: { fields: 60, fieldSize: 200_000, files: 8 } });
        bb.on('field', (name, value) => {
            fields[name] = value;
        });
        bb.on('file', (name, stream, info) => {
            const rule = rules[name];
            const ext = path.extname(info.filename || '').toLowerCase();
            if (!rule || !info.filename || !rule.exts.includes(ext)) {
                if (rule && info.filename) failed = new Error(`Formato non accettato per ${name}: usa ${rule.exts.join(', ')}`);
                stream.resume();
                return;
            }
            const rel = path.posix.join(rule.folder, `${Date.now().toString(36)}-${randomId(4)}-${clean(info.filename)}`);
            const full = rule.area === 'private' ? privatePath(rel) : mediaPath(rel);
            fs.mkdirSync(path.dirname(full), { recursive: true });
            const out = fs.createWriteStream(full);
            let size = 0;
            const max = rule.maxMb * 1024 * 1024;
            pending.push(
                new Promise((res, rej) => {
                    stream.on('data', (c: Buffer) => {
                        size += c.length;
                        if (size > max) {
                            failed = new Error(`File troppo grande per ${name} (max ${rule.maxMb} MB)`);
                            stream.unpipe(out);
                            stream.resume();
                            out.destroy();
                            fs.rm(full, { force: true }, () => res());
                        }
                    });
                    out.on('finish', () => {
                        if (!failed) files[name] = { rel, area: rule.area, name: info.filename, size, mime: info.mimeType };
                        res();
                    });
                    out.on('error', rej);
                    stream.pipe(out);
                })
            );
        });
        bb.on('error', reject);
        bb.on('close', () => {
            Promise.all(pending)
                .then(() => {
                    if (failed) {
                        for (const f of Object.values(files)) fs.rm(f.area === 'private' ? privatePath(f.rel) : mediaPath(f.rel), { force: true }, () => {});
                        reject(failed);
                    } else resolve({ fields, files });
                })
                .catch(reject);
        });
        req.pipe(bb);
    });
}
