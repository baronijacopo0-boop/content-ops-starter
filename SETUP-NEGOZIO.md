# Attivare negozio, pagamenti e pannello admin

Il sito ora è un'app **Node.js** (Next.js), non più solo pagine statiche. Serve per carrello, pagamenti Stripe, download protetti, email di licenza e pannello `/admin`.

Finché questi passaggi non sono fatti, il sito online resta la versione statica attuale.

## Stato attuale

- **Sito pubblico (Node.js):** https://teal-eland-477862.hostingersite.com
  - Database MySQL `u378303722_jsfshop` collegato.
  - Cartella dei file: `/home/u378303722/jsf-storage`.
  - Pannello `/admin` attivo.
- **Sito di prova:** https://popular-lawngreen-duck-20.hostingersite.com. Usa lo stesso database e la stessa cartella dei file.
- **Webhook Stripe:** `https://teal-eland-477862.hostingersite.com/api/stripe/webhook/`
- **Manca:**
  - le chiavi Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`);
  - l'email per le licenze (`SMTP_*`, `MAIL_FROM`).

  Finché mancano, il sito propone il contatto diretto al posto dell'acquisto online.

**Come aggiungere le chiavi:** hPanel → Siti web → teal-eland-477862 → Node.js → Variabili d'ambiente. **Aggiungi** le nuove variabili, senza cancellare quelle esistenti, e salva: l'app si riavvia da sola.

**Email senza dominio:** con un indirizzo Gmail usa una *password per le app*. Si crea in Account Google → Sicurezza → Verifica in due passaggi → Password per le app. Valori:

| Variabile | Valore |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | il tuo indirizzo Gmail |
| `SMTP_PASS` | la password per le app (non quella normale di Gmail) |
| `MAIL_FROM` | `Jacopo Sei Fuori <il-tuo-indirizzo-gmail>` |

## 1. Hostinger: app Node.js e database

1. **Siti web → Aggiungi sito → App Node.js**. Collega questo repository GitHub (branch `claude/peaceful-goldberg-7xnqqx`) oppure carica il progetto.
   - Build: `npm run build`
   - Avvio: `npm start`
   - Node 20 o superiore
2. **Database → MySQL**: crea un database e un utente, poi segnati nome, utente e password.
3. **Cartella per i file**: crea una cartella fuori dal sito, per esempio `/home/UTENTE/jsf-storage`. Lì finiscono i file originali dei beat, che non sono mai pubblici.

## 2. Stripe

1. Crea l'account su stripe.com e completa la verifica (dati personali/fiscali e IBAN per gli accrediti).
2. **Sviluppatori → Chiavi API**: copia la *chiave segreta*. Inizia con quella di **test** (`sk_test_…`).
3. **Sviluppatori → Webhook → Aggiungi endpoint**:
   - URL: `https://TUO-SITO/api/stripe/webhook/` (con la `/` finale)
   - Eventi:
     - `checkout.session.completed`
     - `checkout.session.async_payment_succeeded`
     - `checkout.session.async_payment_failed`
     - `checkout.session.expired`
     - `charge.refunded`
   - Copia il *signing secret* (`whsec_…`).
4. **Impostazioni → Metodi di pagamento**: attiva quelli che vuoi (carte, Apple Pay, Google Pay…).

Quando tutto funziona in test, sostituisci le due chiavi con quelle **live**.

## 3. Email (consegna licenze)

Crea una casella su Hostinger (es. `ordini@tuodominio.it`). Server SMTP: `smtp.hostinger.com`, porta `465`.

## 4. Variabili d'ambiente

Nel pannello dell'app Node.js su Hostinger inserisci le variabili elencate in `.env.example`:

| Variabile | Cosa mettere |
|---|---|
| `SITE_URL` | indirizzo pubblico del sito, senza `/` finale |
| `NEXT_PUBLIC_SITE_URL` | lo stesso indirizzo (serve per canonical e anteprime social) |
| `DATABASE_URL` | `mysql://utente:password@127.0.0.1:3306/nome_db` |
| `STORAGE_DIR` | la cartella creata al punto 1 |
| `STRIPE_SECRET_KEY` | la chiave segreta di Stripe |
| `STRIPE_WEBHOOK_SECRET` | il signing secret del webhook |
| `SMTP_HOST` | `smtp.hostinger.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | l'indirizzo della casella creata al punto 3 |
| `SMTP_PASS` | la password di quella casella |
| `MAIL_FROM` | mittente delle email, es. `Jacopo Sei Fuori <ordini@tuodominio.it>` |
| `ADMIN_EMAIL` | la tua email per entrare nel pannello |
| `ADMIN_PASSWORD_HASH` | output di `node scripts/hash-password.mjs "una-password-lunga"` |
| `SESSION_SECRET` | output di `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

Le tabelle del database si creano da sole al primo avvio, con i 15 beat e le licenze attuali (stessi prezzi e stesse condizioni).

## 5. Primo accesso al pannello (`/admin`)

1. **Beat**: per ogni beat carica i file originali (MP3, WAV, stems in .zip) e, se vuoi, l'artwork. Una licenza diventa acquistabile online solo quando ci sono tutti i file che consegna. Senza file il sito propone il contatto diretto, come oggi.
2. **Discografia**: completa le bozze di NO PRESSURE VOL I, FUORI SEASON e delle collaborazioni con Limoh e 18lion (copertina, data, tracklist, crediti, link), poi segnale come *Pubblicata*.
3. **Contenuti**:
   - Homepage: testi della hero, la tua storia, filosofia e SEIFUORIMVMNT.
   - Dati legali: titolare, P.IVA, indirizzo. Poi spunta "verificato".
4. **Offerte e codici**: bundle automatici (es. 3 beat = −20%) e codici sconto.

## 6. Prova completa in modalità test

1. Aggiungi un beat al carrello e paga con la carta di test `4242 4242 4242 4242` (qualsiasi data futura e CVC).
2. Controlla che arrivino la pagina con i download, l'email e l'ordine nel pannello.

## Sicurezza

- **File originali**: stanno in `STORAGE_DIR/private` e si scaricano solo con link firmati. I link sono legati a un ordine pagato, durano 30 giorni e valgono massimo 10 download per file.
- **Anteprime**: restano ascoltabili da tutti, come su ogni beat store. Usa anteprime con tag.
- **Prezzi**: sono sempre ricalcolati dal server, il browser non può modificarli.
- **Pannello admin**:
  - password salvata solo come hash scrypt;
  - cookie di sessione firmato (httpOnly, SameSite=Strict, 12 ore);
  - massimo 8 tentativi di accesso ogni 15 minuti;
  - controllo che le modifiche partano dal sito stesso (origine della richiesta).

## Controlli automatici (dopo ogni pubblicazione)

Dal computer, con il progetto scaricato:

```bash
BASE_URL=https://TUO-SITO npm run test:security   # sicurezza e SEO, non modifica nulla
BASE_URL=https://TUO-SITO npm run test:smoke      # prova nel browser (serve: npm i -D playwright && npx playwright install chromium)
```

`test:security` verifica tra l'altro:

- le intestazioni di sicurezza (CSP, anti-iframe, nosniff);
- che il pannello admin non sia accessibile senza login e non sia indicizzato;
- che i file originali e i link di download inventati non siano raggiungibili;
- che il webhook Stripe rifiuti firme false;
- che i prezzi li decida solo il server;
- sitemap, robots, pagine dei beat e 404.

## Cosa protegge il sito

- **Content Security Policy:** gli script si caricano solo dal sito stesso. All'esterno sono ammessi solo i font Google, i video YouTube e la playlist Spotify.
- **Pagamento:** i dati della carta si inseriscono solo sulle pagine di Stripe e non passano mai dal sito.
- **Caricamenti dal pannello:** si accettano solo i formati previsti (mp3, wav, zip, jpg, png, webp), con un limite di dimensione.
- **Limiti di richieste** su login, preventivo, pagamento, ricerca ordini, download e conteggio ascolti.
