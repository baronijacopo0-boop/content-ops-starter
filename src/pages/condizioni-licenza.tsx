import type { GetServerSideProps } from 'next';
import { formatPrice, type Catalog } from '../producer/data';
import { useCatalog } from '../producer/catalog';
import { legalDefaults, type LegalSettings } from '../producer/legal';
import { LegalPage, val } from '../producer/legal-page';
import { SeoHead } from '../producer/seo';

const kind: Record<string, string> = { mp3: 'MP3', wav: 'WAV', stems: 'Multitraccia (stems)' };

export default function Terms({ legal }: { legal: LegalSettings }) {
    const { licenses } = useCatalog();
    return (
        <LegalPage kicker="Licenze" title="Condizioni di licenza" legal={legal}>
            <SeoHead title="Condizioni di licenza | Jacopo Sei Fuori" description="Cosa include ogni licenza dei beat prod. JSF." path="/condizioni-licenza/" />
            <p>
                Le licenze sono concesse da {val(legal.owner, 'nome o ragione sociale')} (“prod. JSF”). Acquistando una licenza ottieni il diritto d’uso del beat
                indicato alle condizioni qui sotto; la proprietà del beat resta del producer, salvo licenza esclusiva con contratto dedicato.
            </p>
            {licenses.map((l) => (
                <section key={l.id} className="mt-8 border border-cream/10 p-5">
                    <h2 className="!mt-0">
                        {l.name} · <span className="text-neon">{formatPrice(l.price)}</span>
                    </h2>
                    <p>
                        <strong>File:</strong> {l.files}
                        {l.deliver?.length ? ` (${l.deliver.map((k) => kind[k] ?? k).join(' + ')})` : ''}
                    </p>
                    <p>
                        <strong>Tag del producer:</strong> {l.tagged === false ? 'senza tag' : 'presente'}
                    </p>
                    <ul>
                        {l.perks.map((p) => (
                            <li key={p}>{p}</li>
                        ))}
                    </ul>
                    {l.terms && <p className="whitespace-pre-line">{l.terms}</p>}
                </section>
            ))}
            <h2>Consegna</h2>
            <p>Dopo il pagamento ricevi via email la conferma con il riepilogo della licenza e i link per scaricare i file, attivi per 30 giorni.</p>
            <h2>Contatti</h2>
            <p>Per licenze esclusive, dubbi o problemi con i file scrivi a {legal.email || 'baronijacopo0@gmail.com'}.</p>
        </LegalPage>
    );
}
Terms.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog; legal: LegalSettings }> = async () => {
    const { catalogProps, getSetting } = await import('../server/props');
    return { props: { catalog: await catalogProps(), legal: await getSetting('legal', legalDefaults) } };
};
