import waveforms from './waveforms.json';

// ---------------------------------------------------------------------------
// Configurazione del sito: modifica qui nome, contatti, beat, licenze e servizi.
// I valori segnati con TODO sono segnaposto da sostituire con quelli reali.
// ---------------------------------------------------------------------------

export const producer = {
    name: 'Jacopo Sei Fuori',
    short: 'JSF',
    tag: 'prod. JSF',
    tagline: 'Beat trap, hip hop, boom bap e philly. Premi play e sei fuori.',
    city: 'Italia', // TODO: la tua città
    contacts: {
        email: 'TODO-email@esempio.com', // TODO
        instagram: 'jacoposeifuori',
        whatsapp: '390000000000', // TODO: numero con prefisso, senza + e spazi
        youtube: 'https://www.youtube.com/@jacoposeifuori',
        spotify: '', // TODO: link profilo (opzionale)
        // Playlist dei brani usciti prodotti da JSF (mostrata in "Chi sono")
        playlist: 'https://open.spotify.com/playlist/6dM7lscwVTrVztTWMxWCfU',
        video: 'https://www.youtube.com/watch?v=-r8vIazxVLk', // video in evidenza in "Chi sono"
        beatstars: '' // TODO: link store (opzionale)
    }
};

export type Beat = {
    slug: string;
    title: string;
    bpm: number;
    key: string;
    duration: number; // secondi
    tags: string[];
    mood: string;
    priceFrom: number;
    featured?: boolean;
    src: string;
    peaks: number[];
};

const beat = (b: Omit<Beat, 'src' | 'peaks'>): Beat => ({
    ...b,
    src: `/beats/${b.slug}.mp3`,
    peaks: (waveforms as Record<string, number[]>)[b.slug]
});

// Categorie del beat store (i filtri seguono quest'ordine)
// Categorie scelte da Jacopo: Trap, Hip Hop, Boom Bap, Philly (niente più Rage / Philly Drill).
// Per i nuovi beat: il primo tag è lo stile principale (decide il gruppo), gli altri sono secondari.
// Es. "hip hop boom bap" -> ['Boom Bap', 'Hip Hop'], "philly trap" -> ['Philly', 'Trap'], "hip hop trap" -> ['Hip Hop', 'Trap'].
export const genres = ['Trap', 'Hip Hop', 'Boom Bap', 'Philly'];

// BPM e tonalità: i primi 5 stimati via analisi audio, gli altri dai nomi dei file (Strade stimato).
export const beats: Beat[] = [
    beat({ slug: 'sei-fuori', title: 'Sei Fuori', bpm: 152, key: 'G# maj', duration: 154, tags: ['Hip Hop', 'Trap'], mood: 'Energico', priceFrom: 10, featured: true }),
    beat({ slug: 'veleno', title: 'Veleno', bpm: 161, key: 'D# min', duration: 169, tags: ['Hip Hop'], mood: 'Aggressivo', priceFrom: 10 }),
    beat({ slug: 'sirene', title: 'Sirene', bpm: 161, key: 'C# min', duration: 170, tags: ['Boom Bap', 'Hip Hop'], mood: 'Cupo', priceFrom: 10 }),
    beat({ slug: 'notte-fonda', title: 'Notte Fonda', bpm: 76, key: 'D# min', duration: 126, tags: ['Hip Hop'], mood: 'Notturno', priceFrom: 10 }),
    beat({ slug: 'luce', title: 'Luce', bpm: 72, key: 'C maj', duration: 132, tags: ['Trap'], mood: 'Melodico', priceFrom: 10 }),
    beat({ slug: 'freddo', title: 'Freddo', bpm: 128, key: 'E min', duration: 227, tags: ['Trap'], mood: 'Gelido', priceFrom: 10 }),
    beat({ slug: 'adrenalina', title: 'Adrenalina', bpm: 163, key: 'A min', duration: 165, tags: ['Boom Bap', 'Hip Hop'], mood: 'Esplosivo', priceFrom: 10 }),
    beat({ slug: 'fuoco', title: 'Fuoco', bpm: 153, key: 'D min', duration: 201, tags: ['Philly', 'Trap'], mood: 'Energico', priceFrom: 10 }),
    beat({ slug: 'corsa', title: 'Corsa', bpm: 130, key: 'G# min', duration: 134, tags: ['Trap'], mood: 'Veloce', priceFrom: 10 }),
    beat({ slug: 'blocco', title: 'Blocco', bpm: 120, key: 'C min', duration: 208, tags: ['Trap'], mood: 'Crudo', priceFrom: 10 }),
    beat({ slug: 'strade', title: 'Strade', bpm: 129, key: 'C# min', duration: 180, tags: ['Trap'], mood: 'Notturno', priceFrom: 10 }),
    beat({ slug: 'ricordi', title: 'Ricordi', bpm: 119, key: 'F min', duration: 178, tags: ['Trap'], mood: 'Malinconico', priceFrom: 10 }),
    beat({ slug: 'frenesia', title: 'Frenesia', bpm: 170, key: 'C min', duration: 181, tags: ['Philly'], mood: 'Aggressivo', priceFrom: 10 }),
    beat({ slug: 'abisso', title: 'Abisso', bpm: 150, key: 'B min', duration: 171, tags: ['Trap'], mood: 'Cupo', priceFrom: 10 }),
    beat({ slug: 'fumo', title: 'Fumo', bpm: 121, key: 'C# min', duration: 159, tags: ['Trap'], mood: 'Rilassato', priceFrom: 10 })
];

export type License = {
    id: string;
    name: string;
    price: number | null; // null = su richiesta
    files: string;
    perks: string[];
    highlight?: boolean;
};

// Nessun limite di stream: si paga in base ai file. Il tag del producer resta sempre.
const usage = ['Stream e vendite illimitati', 'Videoclip illimitati', 'Live illimitati', 'Credit obbligatorio: prod. JSF'];

export const licenses: License[] = [
    {
        id: 'mp3',
        name: 'MP3',
        price: 10,
        files: 'Beat in MP3 320kbps con tag',
        perks: usage
    },
    {
        id: 'wav',
        name: 'WAV',
        price: 20,
        files: 'Beat in WAV alta qualità + MP3, con tag',
        perks: usage,
        highlight: true
    },
    {
        id: 'stems',
        name: 'Multitraccia',
        price: 30,
        files: 'Stems di tutti gli strumenti + WAV + MP3, con tag',
        perks: ['Tracce separate per mixare il pezzo', ...usage]
    },
    {
        id: 'exclusive',
        name: 'Esclusiva',
        price: null,
        files: 'Tutti i file + diritti esclusivi',
        perks: ['Il beat è solo tuo e viene rimosso dallo store', 'Stream, video e live illimitati', 'Contratto personalizzato', 'Credit obbligatorio: prod. JSF']
    }
];

export const services = [
    {
        title: 'Beat su misura',
        text: 'Partiamo dalle tue reference e costruiamo il beat attorno alla tua voce: BPM, mood e struttura pensati per il pezzo.'
    },
    {
        title: 'Mix & Master',
        text: 'Voce e beat che suonano come un pezzo vero: pulizia, spazio, punch e un master pronto per le piattaforme. Anche a distanza: mi mandi le tracce online.'
    },
    {
        title: 'Collab & Sessioni',
        text: 'Artisti, producer, topliner: se hai un progetto serio scrivimi e vediamo cosa tirare fuori insieme.'
    }
];

export const formatPrice = (p: number | null) => (p === null ? 'Su richiesta' : `€${p.toFixed(2).replace('.', ',')}`);

export const formatTime = (s: number) => {
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
};

export const contactLinks = (message: string, subject = 'Info beat') => {
    const { email, instagram, whatsapp } = producer.contacts;
    return {
        email: `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
        whatsapp: `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`,
        instagram: `https://ig.me/m/${instagram}`
    };
};

// ---------------------------------------------------------------------------
// Prenotazioni studio (session di rec, mix, mix & master).
// TODO: prezzi, orari e giorni proposti da me: correggili con i tuoi.
// ---------------------------------------------------------------------------
export type StudioService = {
    id: 'rec' | 'mix' | 'mixmaster';
    name: string;
    short: string;
    text: string;
    perks: string[];
};

export const studio = {
    services: [
        {
            id: 'rec',
            name: 'Session di rec',
            short: 'Rec',
            text: 'Registri in studio con me al banco: voce, doppie e adlib, con il beat già pronto o da costruire insieme.',
            perks: ['Fonico incluso', 'Take e comping', 'File della session a fine giornata']
        },
        {
            id: 'mix',
            name: 'Mix',
            short: 'Mix',
            text: 'Anche a distanza, da qualsiasi città: mi mandi le tracce online e ti restituisco il pezzo pulito, largo e con la voce davanti.',
            perks: ['Anche a distanza', '2 revisioni incluse', 'Tuning della voce', 'Consegna in WAV']
        },
        {
            id: 'mixmaster',
            name: 'Mix & Master',
            short: 'Mix & Master',
            text: 'Il pacchetto completo, anche a distanza: mi mandi le tracce online e ricevi mix e master pronti per Spotify, Apple Music e YouTube.',
            perks: ['Anche a distanza', '2 revisioni incluse', 'Master per le piattaforme', 'Consegna in WAV + MP3']
        }
    ] as StudioService[],
    recHourly: 10, // € l'ora
    // Pacchetti orari della session di rec (€10/ora): ore → prezzo
    recPackages: [
        { hours: 2, price: 20 },
        { hours: 4, price: 40 },
        { hours: 8, price: 80, label: 'Giornata' }
    ],
    mixPrice: 15, // a brano
    mixMasterPrice: 20, // a brano
    recAddMixMaster: 20, // Mix & Master aggiunto a una session (a brano)
    slots: ['10:00', '14:00', '17:00', '20:00'],
    closedWeekdays: [0] as number[], // 0 = domenica
    daysAhead: 28
};
