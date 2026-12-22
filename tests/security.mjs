// Controlli automatici di sicurezza e SEO sul sito in esecuzione.
// Uso: BASE_URL=http://localhost:3000 npm run test:security   (oppure l'indirizzo pubblico)
// Non crea ordini e non modifica dati: solo richieste che devono essere rifiutate o pagine pubbliche.
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const origin = { Origin: BASE };
let failed = 0;

async function check(name, fn) {
    try {
        await fn();
        console.log(`  ok  ${name}`);
    } catch (e) {
        failed++;
        console.log(`  NO  ${name}\n      ${e.message}`);
    }
}
const expect = (cond, msg) => {
    if (!cond) throw new Error(msg);
};
const req = (path, init = {}) => fetch(BASE + path, { redirect: 'manual', ...init });
const post = (path, body, headers = {}) => req(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

console.log(`Controlli su ${BASE}\n`);

await check('intestazioni di sicurezza sulla home', async () => {
    const r = await req('/');
    expect(r.status === 200, `stato ${r.status}`);
    for (const h of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy'])
        expect(r.headers.get(h), `manca ${h}`);
    const csp = r.headers.get('content-security-policy');
    expect(csp.includes("object-src 'none'") && csp.includes("frame-ancestors 'self'"), 'CSP incompleta');
    expect(!r.headers.get('x-powered-by'), 'x-powered-by visibile');
});

await check('pannello admin non indicizzato e non in cache', async () => {
    const r = await req('/admin/');
    expect(r.status === 200, `stato ${r.status}`);
    expect(/noindex/.test(r.headers.get('x-robots-tag') || ''), 'manca X-Robots-Tag noindex');
    expect(/no-store/.test(r.headers.get('cache-control') || ''), 'manca no-store');
});

await check('API admin rifiutano chi non è loggato', async () => {
    for (const p of ['/api/admin/stats/', '/api/admin/beats/', '/api/admin/orders/', '/api/admin/settings/']) {
        const r = await req(p);
        expect(r.status === 401, `${p} → ${r.status}`);
    }
});

await check('cookie di sessione falsificato rifiutato', async () => {
    const r = await req('/api/admin/stats/', { headers: { Cookie: 'jsf_admin=admin.9999999999999.ZmFrZQ' } });
    expect(r.status === 401, `stato ${r.status}`);
});

await check('login senza Origin del sito rifiutato', async () => {
    const r = await post('/api/admin/login/', { email: 'x@example.com', password: 'sbagliata' });
    expect(r.status === 403, `stato ${r.status}`);
});

await check('login con password sbagliata rifiutato', async () => {
    const r = await post('/api/admin/login/', { email: 'nessuno@example.com', password: 'password-sbagliata' }, origin);
    expect([401, 429].includes(r.status), `stato ${r.status}`);
});

await check('file originali e percorsi fuori cartella non raggiungibili', async () => {
    for (const p of ['/media/../private/x', '/media/..%2f..%2fpackage.json', '/media/%2e%2e/%2e%2e/.env.local', '/api/media/..%2f..%2f.env.local', '/storage/private/']) {
        const r = await req(p);
        // 403 = bloccato prima ancora del sito dal firewall dell'hosting
        expect([400, 403, 404, 308].includes(r.status), `${p} → ${r.status}`);
        if (r.status === 308) {
            const r2 = await req(r.headers.get('location'));
            expect(r2.status === 404 || r2.status === 400, `${p} (dopo redirect) → ${r2.status}`);
        }
    }
});

await check('link di download inventato rifiutato', async () => {
    const r = await req('/api/download/' + 'a'.repeat(48) + '/');
    expect(r.status === 404, `stato ${r.status}`);
});

await check('webhook Stripe con firma non valida rifiutato', async () => {
    const r = await req('/api/stripe/webhook/', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': 't=1,v1=falsa' }, body: '{"type":"checkout.session.completed"}' });
    expect(r.status === 400 || r.status === 503, `stato ${r.status}`);
});

await check('prezzi decisi dal server (il prezzo inviato dal browser viene ignorato)', async () => {
    const r = await post('/api/cart/quote/', { items: [{ slug: 'fuoco', license: 'mp3', price: 0.01 }] });
    if (r.status === 503) return; // negozio non ancora attivo: niente da verificare
    const d = await r.json();
    if (r.status === 400) return expect(d.error, 'errore senza messaggio');
    // licenza non acquistabile online (Stripe non configurato o file non caricati): nessuna riga a pagamento
    if (d.lines?.length === 0) return expect(d.errors?.length > 0 && d.totalCents === 0, 'preventivo vuoto senza spiegazione');
    expect(r.status === 200, `stato ${r.status}`);
    const total = d.total_cents ?? d.totalCents ?? d.total;
    expect(total === undefined || total >= 50, `totale sospetto: ${JSON.stringify(d).slice(0, 200)}`);
});

await check('licenza inesistente rifiutata (preventivo e pagamento)', async () => {
    const items = [{ slug: 'fuoco', license: 'gratis' }];
    const r = await post('/api/cart/quote/', { items });
    if (r.status === 503) return;
    const d = await r.json();
    expect(d.lines.length === 0 && d.errors.length > 0 && d.totalCents === 0, `preventivo accettato: ${JSON.stringify(d).slice(0, 200)}`);
    const c = await post('/api/checkout/', { items, email: 'test@example.com', acceptTerms: true });
    expect(c.status >= 400, `pagamento avviato con licenza inesistente (stato ${c.status})`);
});

await check('metodi non previsti rifiutati', async () => {
    const r = await req('/api/play/');
    expect(r.status === 405, `stato ${r.status}`);
});

await check('ricerca ordini: email non valida rifiutata', async () => {
    const r = await post('/api/orders/lookup/', { email: 'non-una-email' });
    expect(r.status === 400 || r.status === 429, `stato ${r.status}`);
});

await check('SEO: sitemap, robots, pagina beat, 404', async () => {
    const s = await req('/sitemap.xml');
    expect(s.status === 200 && (await s.text()).includes('/beat/'), 'sitemap senza beat');
    // Sui domini temporanei *.hostingersite.com il robots.txt lo impone Hostinger (niente Google): controllo solo sul dominio vero
    if (!new URL(BASE).hostname.endsWith('.hostingersite.com')) {
        const rb = await (await req('/robots.txt')).text();
        expect(rb.includes('Disallow: /admin/') && rb.includes('Sitemap:'), 'robots incompleto');
    }
    const b = await req('/beat/sei-fuori/');
    const html = await b.text();
    expect(b.status === 200 && html.includes('MusicRecording') && html.includes('rel="canonical"'), 'pagina beat senza dati strutturati o canonical');
    expect((await req('/beat/non-esiste/')).status === 404, 'beat inesistente non dà 404');
    expect((await req('/pagina-che-non-esiste/')).status === 404, 'pagina inesistente non dà 404');
});

console.log(failed ? `\n${failed} controlli NON superati` : '\nTutti i controlli superati');
process.exit(failed ? 1 : 0);
