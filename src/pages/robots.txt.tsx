import type { GetServerSideProps } from 'next';
import { SITE } from '../producer/seo';

export default function Robots() {
    return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=86400');
    res.end(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /ordine/\nDisallow: /carrello/\n\nSitemap: ${SITE}/sitemap.xml\n`);
    return { props: {} };
};
