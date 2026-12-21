import type { GetServerSideProps } from 'next';
import { useState, type FormEvent } from 'react';
import type { Catalog } from '../producer/data';
import { PageWrap } from '../producer/page';
import { SeoHead } from '../producer/seo';

export default function OrdersPage() {
    const [email, setEmail] = useState('');
    const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
    const [msg, setMsg] = useState('');
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setState('sending');
        const r = await fetch('/api/orders/lookup/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }).catch(() => null);
        const data = r ? await r.json().catch(() => ({})) : {};
        if (r?.ok) setState('sent');
        else {
            setState('error');
            setMsg(data.error || 'Non riesco a inviare l’email adesso.');
        }
    };
    return (
        <PageWrap kicker="Storico" title="I miei ordini" narrow>
            <SeoHead title="I miei ordini | Jacopo Sei Fuori" description="Recupera licenze e download dei beat acquistati." path="/ordini/" noindex />
            <p className="mb-6 text-cream/75">Inserisci l’email usata per l’acquisto: se ci sono ordini pagati ti mando subito i link per scaricare di nuovo i file e rivedere le licenze.</p>
            {state === 'sent' ? (
                <p className="border border-neon/40 bg-neon/10 p-4 text-cream/85">Fatto. Se l’email corrisponde a degli ordini, tra poco ricevi i link (controlla anche lo spam).</p>
            ) : (
                <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input flex-1" placeholder="nome@email.it" aria-label="Email" autoComplete="email" />
                    <button className="btn-neon justify-center" disabled={state === 'sending'}>
                        {state === 'sending' ? 'Invio…' : 'Mandami i link'}
                    </button>
                </form>
            )}
            {state === 'error' && <p className="mt-3 text-sm text-red-300">{msg}</p>}
        </PageWrap>
    );
}
OrdersPage.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog }> = async () => {
    const { catalogProps } = await import('../server/props');
    return { props: { catalog: await catalogProps() } };
};
