/**
 * @type {import('next').NextConfig}
 */
// Il sito gira come app Node.js (next start): serve per carrello, pagamenti Stripe,
// download protetti e pannello admin. Configurazione nelle variabili d'ambiente (vedi .env.example).
const securityHeaders = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
    ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : [])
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
            { source: '/beats/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] }
        ];
    }
};

module.exports = nextConfig;
