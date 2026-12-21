// Testi della homepage modificabili dal pannello admin (Impostazioni → Homepage).
// I valori qui sono quelli attuali del sito; il pannello li sovrascrive.
export type HomeSettings = {
    heroKicker: string;
    heroText: string;
    philosophy: string;
    aboutTitle: string;
    aboutText: string;
    movement: string;
};
export const homeDefaults: HomeSettings = {
    heroKicker: 'Producer · Cantù',
    heroText: 'Beat trap, hip hop, boom bap e philly pronti da registrare, licenze chiare e beat su misura per il tuo prossimo pezzo.',
    philosophy: 'Senza sacrificio non c’è vittoria',
    aboutTitle: '',
    aboutText: '',
    movement: 'SEIFUORIMVMNT'
};
