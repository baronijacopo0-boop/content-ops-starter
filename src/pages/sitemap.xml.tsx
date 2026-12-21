import type { GetServerSideProps } from 'next';
import { SITE } from '../producer/seo';

// Mappa del sito per i motori di ricerca: home, pagine dei beat e pagine legali
export default function Sitemap() {
    return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
    const { catalogProps } = await import('../server/props');
    const catalog = await catalogProps();
    const urls = [
        { loc: '/', priority: '1.0' },
        ...catalog.beats.map((b) => ({ loc: `/beat/${b.slug}/`, priority: '0.8' })),
        { loc: '/condizioni-licenza/', priority: '0.4' },
        { loc: '/privacy/', priority: '0.2' },
        { loc: '/cookie/', priority: '0.2' }
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u.loc}</loc><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600');
    res.end(xml);
    return { props: {} };
};
