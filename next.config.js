/**
 * @type {import('next').NextConfig}
 */
// Il sito gira come app Node.js (next start): serve per carrello, pagamenti Stripe,
// download protetti e pannello admin. Configurazione nelle variabili d'ambiente (vedi .env.example).
const prod = process.env.NODE_ENV === 'production';

// Content Security Policy: il sito carica script solo da sé stesso; fuori solo font Google, video YouTube e playlist Spotify.
// Gli script inline servono a Next.js (__NEXT_DATA__) e all'intro: niente script da domini esterni.
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${prod ? '' : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob:",
    `connect-src 'self'${prod ? '' : ' ws: wss:'}`,
    'frame-src https://www.youtube-nocookie.com https://www.youtube.com https://open.spotify.com',
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.stripe.com",
    ...(prod ? ['upgrade-insecure-requests'] : [])
].join('; ');

const securityHeaders = [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
    { key: 'X-DNS-Prefetch-Control', value: 'on' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
    ...(prod ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : [])
];

const nextConfig = {
    images: { unoptimized: true },
    env: {
        stackbitPreview: process.env.STACKBIT_PREVIEW
    },
    trailingSlash: true,
    reactStrictMode: true,
    poweredByHeader: false,
    allowedDevOrigins: ['192.168.1.84'],
    async rewrites() {
        return [{ source: '/media/:path*', destination: '/api/media/:path*' }];
    },
    async headers() {
        return [
            { source: '/:path*', headers: securityHeaders },
            { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
            { source: '/beats/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
            { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] },
            { source: '/favicon.png', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] }
        ];
    }
};

module.exports = nextConfig;
