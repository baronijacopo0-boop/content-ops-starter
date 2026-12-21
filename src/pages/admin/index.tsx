import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import { useState, type FormEvent } from 'react';
import { BeatsTab } from '../../producer/admin/beats';
import { api } from '../../producer/admin/kit';
import { ContentTab, LicensesTab, OrdersTab, OverviewTab, PromoTab, ReleasesTab } from '../../producer/admin/tabs';

type Props = { authed: boolean; configured: boolean; db: boolean };

function Login({ configured }: { configured: boolean }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await api('/api/admin/login/', { method: 'POST', json: { email, password } });
            location.reload();
        } catch (err) {
            setError((err as Error).message);
            setBusy(false);
        }
    };
    return (
        <div className="grid min-h-screen place-items-center px-4">
            <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 border border-cream/10 bg-[#070e20] p-6">
                <img src="/images/jsf/monogram-sm.webp" alt="JSF" className="h-10 w-auto self-start" />
                <h1 className="font-display text-2xl font-bold uppercase">Area riservata</h1>
                {!configured && <p className="text-sm text-amber-200">Pannello non ancora configurato sul server (variabili ADMIN_EMAIL, ADMIN_PASSWORD_HASH, SESSION_SECRET).</p>}
                <label className="field">
                    <span>Email</span>
                    <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="field">
                    <span>Password</span>
                    <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </label>
                {error && (
                    <p className="text-sm text-red-300" role="alert">
                        {error}
                    </p>
                )}
                <button className="btn-neon justify-center" disabled={busy || !configured}>
                    {busy ? 'Accesso…' : 'Entra'}
                </button>
            </form>
        </div>
    );
}

const tabs = [
    ['overview', 'Panoramica', OverviewTab],
    ['beats', 'Beat', BeatsTab],
    ['licenses', 'Licenze', LicensesTab],
    ['promo', 'Offerte e codici', PromoTab],
    ['orders', 'Ordini e clienti', OrdersTab],
    ['releases', 'Discografia', ReleasesTab],
    ['content', 'Contenuti', ContentTab]
] as const;

export default function Admin({ authed, configured, db }: Props) {
    const [tab, setTab] = useState<string>('overview');
    const Active = tabs.find((t) => t[0] === tab)![2];
    return (
        <div className="jsf min-h-screen bg-ink font-body text-cream antialiased">
            <Head>
                <title>Admin · JSF</title>
                <meta name="robots" content="noindex, nofollow" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <link rel="icon" href="/favicon.png" />
            </Head>
            {!authed ? (
                <Login configured={configured} />
            ) : (
                <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
                    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <img src="/images/jsf/monogram-sm.webp" alt="" className="h-8 w-auto" />
                            <h1 className="font-display text-xl font-bold uppercase">Pannello JSF</h1>
                        </div>
                        <div className="flex gap-2">
                            <a href="/" className="chip" target="_blank" rel="noreferrer">
                                Vedi sito
                            </a>
                            <button
                                className="chip"
                                onClick={async () => {
                                    await fetch('/api/admin/login/', { method: 'DELETE' });
                                    location.reload();
                                }}
                            >
                                Esci
                            </button>
                        </div>
                    </header>
                    {!db && <p className="mb-4 border border-amber-400/40 p-3 text-amber-200">Database non configurato (DATABASE_URL): il pannello non può salvare nulla.</p>}
                    <nav className="chip-row -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Sezioni">
                        {tabs.map(([id, label]) => (
                            <button key={id} className={`chip shrink-0 ${tab === id ? 'chip--on' : ''}`} onClick={() => setTab(id)} aria-current={tab === id}>
                                {label}
                            </button>
                        ))}
                    </nav>
                    <Active />
                </div>
            )}
        </div>
    );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res }) => {
    const { isAdmin, adminConfigured } = await import('../../server/auth');
    const { dbConfigured } = await import('../../server/db');
    res.setHeader('Cache-Control', 'no-store');
    return { props: { authed: isAdmin(req), configured: adminConfigured(), db: dbConfigured() } };
};
