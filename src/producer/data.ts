import waveforms from './waveforms.json';
import type { HomeSettings } from './home';

// ---------------------------------------------------------------------------
// Configurazione del sito: modifica qui nome, contatti, beat, licenze e servizi.
// I valori segnati con TODO sono segnaposto da sostituire con quelli reali.
// ---------------------------------------------------------------------------

export const producer = {
    name: 'Jacopo Sei Fuori',
    short: 'JSF',
    tag: 'prod. JSF',
    tagline: 'Beat trap, hip hop, boom bap e philly. Premi play e sei fuori.',
    city: 'Cantù',
    contacts: {
        email: 'baronijacopo0@gmail.com',
        instagram: 'jacoposeifuori',
        whatsapp: '393318209286',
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
    // Dal database (pannello admin)
    artwork?: string | null;
    artists?: string[];
    description?: string | null;
    plays?: number; // ascolti reali registrati dal sito
    createdAt?: string;
    buyable?: string[]; // licenze acquistabili online (i file originali sono stati caricati)
    exclusiveAvailable?: boolean;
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
    deliver?: string[]; // formati consegnati: mp3, wav, stems
    tagged?: boolean;
    terms?: string | null;
};

export type Release = {
    slug: string;
    title: string;
    kind: 'ep' | 'single' | 'instrumental' | 'collab' | 'produced' | 'video' | 'upcoming';
    artists: string;
    cover: string | null;
    description: string | null;
    releaseDate: string | null;
    tracklist: { title: string; feat?: string; duration?: string }[];
    credits: string | null;
    links: Record<string, string>;
    videoUrl: string | null;
};

export type Catalog = { beats: Beat[]; licenses: License[]; releases: Release[]; live: boolean; home?: HomeSettings };

export const releaseKinds: Record<Release['kind'], string> = {
    ep: 'EP',
    single: 'Singolo',
    instrumental: 'Strumentale',
    collab: 'Collaborazione',
    produced: 'Prodotto da JSF',
    video: 'Videoclip',
    upcoming: 'Prossima uscita'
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
