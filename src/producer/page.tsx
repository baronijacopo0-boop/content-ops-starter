import type { ReactNode } from 'react';

// Contenitore delle pagine interne (carrello, ordine, legali…)
export function PageWrap({ kicker, title, children, narrow = false }: { kicker: string; title: string; children: ReactNode; narrow?: boolean }) {
    return (
        <section className={`mx-auto px-4 pb-32 pt-28 sm:px-6 sm:pt-32 ${narrow ? 'max-w-2xl' : 'max-w-4xl'}`}>
            <p className="eyebrow mb-3">{kicker}</p>
            <h1 className="font-display text-4xl font-bold uppercase leading-none text-cream sm:text-5xl">{title}</h1>
            <div className="mt-8">{children}</div>
        </section>
    );
}
