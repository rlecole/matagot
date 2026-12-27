import { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/foodCatalog';

interface Props {
    catalog: FoodCatalog | DomainError;
}

export function Page({ catalog }: Props) {
    if (catalog instanceof DomainError) {
        // No ration may be drawn from an invalid catalog, so the page stops here and says why.
        return <p role="alert">{catalog.message}</p>;
    }
    return <h1>Matagot</h1>;
}
