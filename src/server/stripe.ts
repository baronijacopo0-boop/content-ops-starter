import Stripe from 'stripe';

// Chiavi da Stripe Dashboard → Sviluppatori → Chiavi API / Webhook
export const stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

let client: Stripe | null = null;
export function stripe() {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY non configurata');
    if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY);
    return client;
}

export const siteUrl = () => (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
