import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Cartella dati fuori da /public: STORAGE_DIR (consigliata una cartella fuori dalla root del sito,
// così sopravvive ai nuovi deploy). Dentro:
//   private/  file originali dei beat (MP3/WAV/stems): MAI serviti direttamente, solo tramite link di download firmati
//   media/    anteprime caricate e artwork: pubblici via /media/...
export const storageRoot = () => path.resolve(process.env.STORAGE_DIR || path.join(process.cwd(), 'storage'));

function safeJoin(base: string, rel: string) {
    const full = path.resolve(base, rel);
    if (full !== base && !full.startsWith(base + path.sep)) throw new Error('Percorso non valido');
    return full;
}
export const privatePath = (rel: string) => safeJoin(path.join(storageRoot(), 'private'), rel);
export const mediaPath = (rel: string) => safeJoin(path.join(storageRoot(), 'media'), rel);

export const randomId = (bytes = 24) => crypto.randomBytes(bytes).toString('hex');

const cleanName = (name: string) =>
    name
        .normalize('NFKD')
        .replace(/[^\w.\-]+/g, '-')
        .replace(/-+/g, '-')
        .slice(-80);

// Salva un file caricato; ritorna il percorso relativo
export function saveFile(area: 'private' | 'media', folder: string, originalName: string, data: Buffer) {
    const rel = path.posix.join(folder, `${Date.now().toString(36)}-${randomId(4)}-${cleanName(originalName)}`);
    const full = area === 'private' ? privatePath(rel) : mediaPath(rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, data);
    return rel;
}

export function removeFile(area: 'private' | 'media', rel?: string | null) {
    if (!rel) return;
    try {
        fs.unlinkSync(area === 'private' ? privatePath(rel) : mediaPath(rel));
    } catch {
        /* già rimosso */
    }
}

export const mimeFor = (file: string) =>
    ({
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.zip': 'application/zip',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.avif': 'image/avif'
    })[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
