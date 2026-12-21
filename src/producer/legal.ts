// Dati del titolare per privacy, cookie e condizioni: si modificano dal pannello admin (Impostazioni → Dati legali).
// Finché "approved" è false le pagine mostrano l'avviso che il testo è in fase di approvazione.
export type LegalSettings = {
    owner: string; // nome e cognome o ragione sociale
    vatId: string; // partita IVA / codice fiscale
    address: string;
    email: string;
    approved: boolean;
    updatedAt: string;
};
export const legalDefaults: LegalSettings = { owner: '', vatId: '', address: '', email: '', approved: false, updatedAt: '' };
