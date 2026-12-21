import { createContext, useContext, type ReactNode } from 'react';
import { beats, licenses, type Catalog } from './data';
import { homeDefaults } from './home';

// Catalogo arrivato dal server (database). Senza database: i dati di data.ts.
const fallback: Catalog = { beats, licenses, releases: [], live: false, home: homeDefaults };
const CatalogContext = createContext<Catalog>(fallback);

export const CatalogProvider = ({ value, children }: { value?: Catalog | null; children: ReactNode }) => (
    <CatalogContext.Provider value={value ?? fallback}>{children}</CatalogContext.Provider>
);
export const useCatalog = () => {
    const c = useContext(CatalogContext);
    return { ...c, home: { ...homeDefaults, ...(c.home ?? {}) } };
};
