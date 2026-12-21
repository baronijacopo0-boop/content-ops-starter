// Prova nel browser delle funzioni principali, su telefono e computer.
// Uso: BASE_URL=http://localhost:3000 npm run test:smoke   (richiede Playwright: npm i -D playwright && npx playwright install chromium)
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
let chromium;
try {
    ({ chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright'));
} catch {
    console.error('Playwright non installato: npm i -D playwright && npx playwright install chromium');
    process.exit(2);
}
let failed = 0;
const expect = (cond, msg) => {
    if (!cond) throw new Error(msg);
};
const browser = await chromium.launch();
for (const [name, viewport] of [
    ['telefono', { width: 390, height: 844 }],
    ['computer', { width: 1366, height: 900 }]
]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const step = async (label, fn) => {
        try {
            await fn();
            console.log(`  ok  [${name}] ${label}`);
        } catch (e) {
            failed++;
            console.log(`  NO  [${name}] ${label}\n      ${e.message.split('\n')[0]}`);
        }
    };
    await step('home e beat store', async () => {
        await page.goto(BASE + '/', { waitUntil: 'networkidle' });
        if (await page.locator('.pc-intro').count()) {
            await page.locator('.pc-intro').click({ force: true }).catch(() => {});
            await page.waitForTimeout(1200);
        }
        expect((await page.locator('.beat-row').count()) > 0, 'nessun beat nello store');
        expect((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1, 'la pagina scorre in orizzontale');
    });
    await step('ricerca e filtri', async () => {
        const total = await page.locator('.beat-row').count();
        await page.fill('input[aria-label="Cerca beat"]', 'zzzz-nessun-beat');
        await page.waitForTimeout(250);
        expect((await page.locator('.beat-row').count()) === 0, 'la ricerca non filtra');
        await page.fill('input[aria-label="Cerca beat"]', '');
        await page.waitForTimeout(250);
        expect((await page.locator('.beat-row').count()) === total, 'la ricerca non si azzera');
    });
    await step('scheda licenze', async () => {
        await page.locator('.beat-row .btn-buy').first().click();
        await page.waitForTimeout(500);
        expect((await page.getByRole('dialog').count()) === 1, 'la scheda licenze non si apre');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
    });
    await step('pagina di un beat', async () => {
        const href = await page.locator('a[href^="/beat/"]').first().getAttribute('href');
        await page.goto(BASE + href, { waitUntil: 'networkidle' });
        expect((await page.locator('h1').count()) === 1, 'manca il titolo');
        expect((await page.locator('script[type="application/ld+json"]').count()) >= 1, 'mancano i dati strutturati');
    });
    await step('pagine legali e carrello', async () => {
        for (const p of ['/condizioni-licenza/', '/privacy/', '/cookie/', '/carrello/', '/ordini/']) {
            const r = await page.goto(BASE + p);
            expect(r.status() === 200, `${p} → ${r.status()}`);
        }
    });
    await step('nessun errore JavaScript', async () => expect(errors.length === 0, errors.join(' | ')));
    await page.close();
}
await browser.close();
console.log(failed ? `\n${failed} prove NON superate` : '\nTutte le prove superate');
process.exit(failed ? 1 : 0);
