// Genera ADMIN_PASSWORD_HASH: node scripts/hash-password.mjs "la-tua-password"
import crypto from 'crypto';
const password = process.argv[2];
if (!password || password.length < 12) {
    console.error('Usa una password di almeno 12 caratteri: node scripts/hash-password.mjs "password"');
    process.exit(1);
}
const salt = crypto.randomBytes(16);
const key = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
console.log(`scrypt:${salt.toString('base64url')}:${key.toString('base64url')}`);
