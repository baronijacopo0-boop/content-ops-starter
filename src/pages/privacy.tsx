import type { GetServerSideProps } from 'next';
import type { Catalog } from '../producer/data';
import { producer } from '../producer/data';
import { legalDefaults, type LegalSettings } from '../producer/legal';
import { LegalPage, val } from '../producer/legal-page';
import { SeoHead } from '../producer/seo';

export default function Privacy({ legal }: { legal: LegalSettings }) {
    return (
        <LegalPage kicker="Privacy" title="Privacy policy" legal={legal}>
            <SeoHead title="Privacy policy | Jacopo Sei Fuori" description="Come vengono trattati i dati personali su questo sito." path="/privacy/" />
            <h2>Titolare del trattamento</h2>
            <p>
                {val(legal.owner, 'nome o ragione sociale')} · {val(legal.vatId, 'P.IVA / C.F.')} · {val(legal.address, 'indirizzo')} · email:{' '}
                {legal.email || producer.contacts.email}
            </p>
            <h2>Quali dati trattiamo e perché</h2>
            <ul>
                <li>
                    <strong>Acquisti</strong>: email (ed eventualmente nome) e dettagli dell’ordine, per consegnare i file, inviare la licenza e conservare la prova
                    dell’acquisto (esecuzione del contratto e obblighi di legge).
                </li>
                <li>
                    <strong>Pagamenti</strong>: sono gestiti da Stripe Payments Europe Ltd. I dati della carta vengono inseriti sulle pagine di Stripe e non passano da
                    questo sito; riceviamo solo l’esito del pagamento.
                </li>
                <li>
                    <strong>Contatti</strong>: se scrivi via modulo, email, WhatsApp o Instagram usiamo i dati che ci mandi solo per risponderti.
                </li>
                <li>
                    <strong>Statistiche di ascolto</strong>: contiamo quante volte parte ogni beat, in forma aggregata per giorno, senza dati personali e senza cookie.
                </li>
            </ul>
            <h2>Destinatari</h2>
            <p>Stripe (pagamenti), il fornitore di hosting e di posta elettronica (Hostinger) per il funzionamento del sito e l’invio delle email.</p>
            <h2>Conservazione</h2>
            <p>I dati degli ordini sono conservati per il tempo richiesto dagli obblighi fiscali e per dimostrare le licenze concesse; i messaggi di contatto per il tempo necessario a gestire la richiesta.</p>
            <h2>I tuoi diritti</h2>
            <p>
                Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità o opporti al trattamento scrivendo a {legal.email || producer.contacts.email}. Puoi
                anche presentare reclamo al Garante per la protezione dei dati personali.
            </p>
            <p>
                Per i cookie e le tecnologie simili vedi la <a href="/cookie/">cookie policy</a>.
            </p>
        </LegalPage>
    );
}
Privacy.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog; legal: LegalSettings }> = async () => {
    const { catalogProps, getSetting } = await import('../server/props');
    return { props: { catalog: await catalogProps(), legal: await getSetting('legal', legalDefaults) } };
};
