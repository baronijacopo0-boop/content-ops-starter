import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import { Checkout } from '../producer/cart';
import type { Catalog } from '../producer/data';
import { PageWrap } from '../producer/page';
import { SeoHead } from '../producer/seo';

export default function CartPage() {
    const { query } = useRouter();
    return (
        <PageWrap kicker="Cassa" title="Il tuo carrello" narrow>
            <SeoHead title="Carrello | Jacopo Sei Fuori" description="Riepilogo dei beat scelti e pagamento sicuro." path="/carrello/" noindex />
            {query.annullato && <p className="mb-6 border border-cream/15 p-3 text-sm text-cream/75">Pagamento annullato: il carrello è ancora qui, puoi riprovare quando vuoi.</p>}
            <Checkout />
        </PageWrap>
    );
}
CartPage.shell = true;

export const getServerSideProps: GetServerSideProps<{ catalog: Catalog }> = async () => {
    const { catalogProps } = await import('../server/props');
    return { props: { catalog: await catalogProps() } };
};
