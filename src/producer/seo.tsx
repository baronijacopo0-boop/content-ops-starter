import Head from 'next/head';

// Indirizzo pubblico per canonical e Open Graph (NEXT_PUBLIC_SITE_URL, altrimenti il dominio Hostinger attuale)
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://teal-eland-477862.hostingersite.com').replace(/\/$/, '');

export function SeoHead({
    title,
    description,
    path,
    image = '/images/jsf/og.jpg',
    type = 'website',
    noindex = false,
    jsonLd
}: {
    title: string;
    description: string;
    path: string;
    image?: string;
    type?: string;
    noindex?: boolean;
    jsonLd?: object | object[];
}) {
    const url = `${SITE}${path}`;
    const img = image.startsWith('http') ? image : `${SITE}${image}`;
    return (
        <Head>
            <title>{title}</title>
            <meta name="description" content={description} />
            <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
            <meta name="theme-color" content="#050a16" />
            {noindex ? <meta name="robots" content="noindex, nofollow" /> : <link rel="canonical" href={url} />}
            <meta property="og:site_name" content="Jacopo Sei Fuori" />
            <meta property="og:locale" content="it_IT" />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={url} />
            <meta property="og:image" content={img} />
            {image === '/images/jsf/og.jpg' && <meta property="og:image:width" content="1200" />}
            {image === '/images/jsf/og.jpg' && <meta property="og:image:height" content="630" />}
            <meta property="og:image:alt" content={title} />
            <meta property="og:type" content={type} />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={img} />
            <link rel="icon" href="/favicon.png" />
            <link rel="apple-touch-icon" href="/images/jsf/apple-touch-icon.png" />
            {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
        </Head>
    );
}
