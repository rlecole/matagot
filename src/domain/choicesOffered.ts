import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';

export const referenceWeightsOffered = (_cat: Cat, catalog: FoodCatalog): readonly number[] => {
    const weights = new Set(catalog.flatMap(({ guide }) => guide.rows.map(({ lb }) => lb)));
    return [...weights].toSorted((one, other) => one - other);
};
