import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { FoodCatalog } from './foodCatalog';
import { ration, type Ration } from './ration';

// A food with no Program is shown on the Cat's card instead of its Ration; any other failure is a bug.
export const readRation = (cat: Cat, catalog: FoodCatalog): Ration | DomainError => {
    try {
        return ration(cat, catalog);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return error;
        }
        throw error;
    }
};
