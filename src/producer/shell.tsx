import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/router';
import type { Beat, Catalog } from './data';
import { CatalogProvider, useCatalog } from './catalog';
import { CartDrawer, CartProvider } from './cart';
import { PlayerProvider, usePlayer } from './player';
import { PcIntro } from './intro';
import { ScrollFx, useReveal } from './motion';
import { Footer, LicenseModal, Nav, PlayerBar } from './sections';

type BuyFn = (beat: Beat, license?: string) => void;
const BuyContext = createContext<BuyFn>(() => {});
export const useBuy = () => useContext(BuyContext);

// Conta un ascolto reale la prima volta che un beat parte in questa visita
function PlayTracker() {
    const { current, playing } = usePlayer();
    const { live } = useCatalog();
    const sent = useRef(new Set<string>());
    useEffect(() => {
        if (!live || !playing || !current || sent.current.has(current.slug)) return;
        sent.current.add(current.slug);
        fetch('/api/play/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: current.slug }), keepalive: true }).catch(() => {});
    }, [current, playing, live]);
    return null;
}

function Frame({ children }: { children: ReactNode }) {
    const router = useRouter();
    const [buying, setBuying] = useState<{ beat: Beat; license?: string } | null>(null);
    const close = useCallback(() => setBuying(null), []);
    const buy = useCallback<BuyFn>((beat, license) => setBuying({ beat, license }), []);
    useReveal();
    // Dopo un cambio pagina verso un'ancora (/#beat) il contenuto arriva dopo: riallineo lo scroll
    useEffect(() => {
        const onDone = (url: string) => {
            const id = url.split('#')[1];
            if (!id) return;
            [60, 400].forEach((ms) => window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), ms));
        };
        router.events.on('routeChangeComplete', onDone);
        return () => router.events.off('routeChangeComplete', onDone);
    }, [router.events]);
    return (
        <BuyContext.Provider value={buy}>
            {router.pathname === '/' && <PcIntro />}
            <div className="jsf min-h-screen bg-ink font-body text-cream antialiased">
                <a href="#contenuto" className="skip-link">
                    Vai al contenuto
                </a>
                <ScrollFx />
                <Nav />
                <main id="contenuto">{children}</main>
                <Footer />
                <PlayerBar onBuy={buy} />
                <LicenseModal beat={buying?.beat ?? null} initial={buying?.license} onClose={close} />
                <CartDrawer />
                <PlayTracker />
            </div>
        </BuyContext.Provider>
    );
}

// Guscio comune alle pagine del sito: il player continua a suonare cambiando pagina
export function SiteShell({ catalog, children }: { catalog?: Catalog | null; children: ReactNode }) {
    const [cat, setCat] = useState(catalog ?? null);
    useEffect(() => {
        if (catalog) setCat(catalog);
    }, [catalog]);
    return (
        <CatalogProvider value={cat}>
            <CartProvider>
                <PlayerProvider>
                    <Frame>{children}</Frame>
                </PlayerProvider>
            </CartProvider>
        </CatalogProvider>
    );
}
