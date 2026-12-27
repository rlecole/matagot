import { DomainError } from '@/domain/domainError';
import { parseFoodCatalog, type FoodCatalog } from '@/domain/foodCatalog';

interface Props {
    catalogFile: unknown;
}

const readCatalog = (catalogFile: unknown): FoodCatalog | DomainError => {
    try {
        return parseFoodCatalog(catalogFile);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return error;
        }
        throw error;
    }
};

export function Page({ catalogFile }: Props) {
    const catalog = readCatalog(catalogFile);
    if (catalog instanceof DomainError) {
        // No ration may be drawn from an invalid catalog, so the page stops here and says why.
        return <p role="alert">{catalog.message}</p>;
    }
    return <h1>Matagot</h1>;
}
