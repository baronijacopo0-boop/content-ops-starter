import type { GetServerSideProps } from 'next';
import type { Catalog } from '../producer/data';
import { legalDefaults, type LegalSettings } from '../producer/legal';
import { LegalPage } from '../producer/legal-page';
import { SeoHead } from '../producer/seo';

export default function Cookie({ legal }: { legal: LegalSettings }) {
    return (
        <LegalPage kicker="Cookie" title="Cookie policy" legal={legal}>
            <SeoHead title="Cookie policy | Jacopo Sei Fuori" description="Cookie e memorizzazione locale usati dal sito." path="/cookie/" />
            <p>Questo sito non usa cookie di profilazione né strumenti di pubblicità o analisi di terze parti.</p>
            <h2>Tecnici, sempre attivi</h2>
            <ul>
                <li>
                    <strong>Memoria locale del browser</strong> (<code>jsf-carrello</code>, <code>jsf-preferiti</code>): ricorda il carrello e i beat salvati nei preferiti. Restano
                    sul tuo dispositivo e non vengono inviati a nessuno.
                </li>
                <li>
                    <strong>jsf_admin</strong>: cookie di sessione dell’area riservata, solo per l’amministratore del sito.
                </li>
            </ul>
            <h2>Contenuti di terze parti</h2>
            <ul>
                <li>
                    <strong>YouTube</strong> (modalità privacy avanzata, youtube-nocookie.com): il video si carica solo quando premi play.
                </li>
                <li>
                    <strong>Spotify</strong>: il lettore della playlist è fornito da Spotify, che può impostare i propri cookie quando viene caricato.
                </li>
                <li>
                    <strong>Stripe</strong>: durante il pagamento sei sulle pagine di Stripe, che usa cookie tecnici e antifrode.
                </li>
            </ul>
            <p>Puoi cancellare cookie e memoria locale in qualsiasi momento dalle impostazioni del browser.</p>
        </LegalPage>
    );
}
Cookie.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog; legal: LegalSettings }> = async () => {
    const { catalogProps, getSetting } = await import('../server/props');
    return { props: { catalog: await catalogProps(), legal: await getSetting('legal', legalDefaults) } };
};
