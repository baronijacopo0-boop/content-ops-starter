import type { ReactNode } from 'react';
import type { LegalSettings } from './legal';
import { PageWrap } from './page';

export const Missing = ({ label }: { label: string }) => <span className="bg-amber-400/15 px-1 text-amber-200">[{label} – da completare]</span>;
export const val = (v: string, label: string) => (v ? v : <Missing label={label} />);

export function LegalPage({ kicker, title, legal, children }: { kicker: string; title: string; legal: LegalSettings; children: ReactNode }) {
    return (
        <PageWrap kicker={kicker} title={title}>
            {!legal.approved && (
                <p className="mb-8 border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
                    Documento in fase di approvazione: alcuni dati del titolare devono ancora essere confermati.
                </p>
            )}
            <div className="legal max-w-none text-[15px] leading-relaxed text-cream/80">{children}</div>
            {legal.updatedAt && <p className="mt-10 text-xs text-cream/50">Ultimo aggiornamento: {legal.updatedAt}</p>}
        </PageWrap>
    );
}
