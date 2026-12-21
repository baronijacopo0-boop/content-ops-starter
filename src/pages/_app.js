import '../css/main.css';
import { SiteShell } from '../producer/shell';

// Le pagine del sito JSF (Component.shell = true) condividono player, carrello e catalogo:
// la musica non si ferma quando si cambia pagina.
export default function MyApp({ Component, pageProps }) {
    if (Component.shell) {
        return (
            <SiteShell catalog={pageProps.catalog}>
                <Component {...pageProps} />
            </SiteShell>
        );
    }
    return <Component {...pageProps} />;
}
