import type { ReactNode } from 'react';
import { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/food/foodCatalog';

interface Props {
    catalog: FoodCatalog | DomainError;
    app: (catalog: FoodCatalog) => ReactNode;
}

export function Page({ catalog, app }: Props) {
    if (catalog instanceof DomainError) {
        // No ration may be drawn from an invalid catalog, so the page stops here and says why.
        return <p role="alert">{catalog.message}</p>;
    }
    return app(catalog);
}
