import Head from 'next/head';
import { useCallback, useState } from 'react';
import { producer, type Beat } from '../producer/data';
import { Booking } from '../producer/booking';
import { Marquee, ScrollFx, useReveal } from '../producer/motion';
import { PlayerProvider } from '../producer/player';
import { BeatStore } from '../producer/beatstore';
import { PcIntro, introBootScript } from '../producer/intro';
import { About, Contact, Footer, Hero, LicenseModal, Licenses, Nav, PlayerBar, Services } from '../producer/sections';

const description = `${producer.name} (${producer.short}) – producer trap, hip hop, boom bap e philly. Ascolta i beat, scegli la licenza o richiedi un beat su misura.`;

export default function Home() {
    const [buying, setBuying] = useState<{ beat: Beat; license?: string } | null>(null);
    const close = useCallback(() => setBuying(null), []);
    const buy = useCallback((beat: Beat, license?: string) => setBuying({ beat, license }), []);
    useReveal();
    return (
        <PlayerProvider>
            <Head>
                <title>{`${producer.name} | Beat Trap, Hip Hop, Boom Bap & Philly`}</title>
                <meta name="description" content={description} />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <meta name="theme-color" content="#000000" />
                <meta property="og:title" content={`${producer.name} | Beat Trap, Hip Hop, Boom Bap & Philly`} />
                <meta property="og:description" content={description} />
                <meta property="og:image" content="/images/jsf/icon-512.png" />
                <meta property="og:type" content="website" />
                <link rel="icon" href="/favicon.png" />
                <link rel="apple-touch-icon" href="/images/jsf/apple-touch-icon.png" />
                <script dangerouslySetInnerHTML={{ __html: introBootScript }} />
            </Head>
            <div className="jsf min-h-screen bg-ink font-body text-cream antialiased">
                <PcIntro />
                <ScrollFx />
                <Nav />
                <main>
                    <Hero />
                    <Marquee items={['Trap', 'Hip Hop', 'Boom Bap', 'Philly', 'prod. JSF', 'Beat su misura', 'Mix & Master']} />
                    <div className="scene"><BeatStore onBuy={buy} /></div>
                    <div className="scene"><Licenses /></div>
                    <div className="scene"><Services /></div>
                    <div className="scene"><Booking /></div>
                    <Marquee items={['Premi play', 'Sei fuori', 'Jacopo Sei Fuori', 'JSF', 'Premi play', 'Sei fuori']} />
                    <div className="scene"><About /></div>
                    <div className="scene"><Contact /></div>
                </main>
                <Footer />
                <PlayerBar onBuy={buy} />
                <LicenseModal beat={buying?.beat ?? null} initial={buying?.license} onClose={close} />
            </div>
        </PlayerProvider>
    );
}
