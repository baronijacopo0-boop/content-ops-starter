import Link from 'next/link';
import { SeoHead } from '../producer/seo';
import { PageWrap } from '../producer/page';

// Pagina non trovata, con il player e il menu del sito
export default function NotFound() {
    return (
        <PageWrap kicker="Errore 404" title="Sei fuori strada." narrow>
            <SeoHead title="Pagina non trovata | Jacopo Sei Fuori" description="La pagina che cerchi non esiste." path="/404/" noindex />
            <p className="text-lg text-cream/70">Questa pagina non esiste o il beat non è più nello store.</p>
            <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/#beat" className="btn-neon">
                    Vai ai beat
                </Link>
                <Link href="/" className="btn-ghost">
                    Home
                </Link>
            </div>
        </PageWrap>
    );
}
NotFound.shell = true;
