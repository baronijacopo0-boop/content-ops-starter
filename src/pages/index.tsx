import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import { producer, type Catalog } from '../producer/data';
import { Marquee } from '../producer/motion';
import { BeatStore } from '../producer/beatstore';
import { introBootScript } from '../producer/intro';
import { About, Contact, Hero, Licenses, Services } from '../producer/sections';
import { useBuy } from '../producer/shell';
import { Discography } from '../producer/discography';
import { SeoHead } from '../producer/seo';

const description = `${producer.name} (${producer.short}) – producer trap, hip hop, boom bap e philly. Ascolta i beat, scegli la licenza o richiedi un beat su misura.`;

export default function Home() {
    const buy = useBuy();
    return (
        <>
            <SeoHead title={`${producer.name} | Beat Trap, Hip Hop, Boom Bap & Philly`} description={description} path="/" />
            <Head>
                <script dangerouslySetInnerHTML={{ __html: introBootScript }} />
            </Head>
            <Hero />
            <Marquee items={['Trap', 'Hip Hop', 'Boom Bap', 'Philly', 'prod. JSF', 'Beat su misura', 'Mix & Master']} />
            <div className="scene">
                <BeatStore onBuy={buy} />
            </div>
            <div className="scene">
                <Discography />
            </div>
            <div className="scene">
                <Licenses />
            </div>
            <div className="scene">
                <Services />
            </div>
            <Marquee items={['Premi play', 'Sei fuori', 'Jacopo Sei Fuori', 'JSF', 'Premi play', 'Sei fuori']} />
            <div className="scene">
                <About />
            </div>
            <div className="scene">
                <Contact />
            </div>
        </>
    );
}
Home.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog }> = async ({ res }) => {
    const { getCatalog } = await import('../server/catalog');
    let catalog: Catalog;
    try {
        catalog = await getCatalog();
    } catch (e) {
        console.error('[home] catalogo dal database non disponibile, uso quello di base', e);
        const data = await import('../producer/data');
        catalog = { beats: data.beats.map((b) => ({ ...b, buyable: [], exclusiveAvailable: true, artists: [] })), licenses: data.licenses, releases: [], live: false };
    }
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    return { props: { catalog } };
};
