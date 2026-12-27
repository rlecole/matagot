import { DomainError } from '@/domain/domainError';
import { parseFoodCatalog, type FoodCatalog } from '@/domain/foodCatalog';

// A catalog problem is shown on the page; any other failure is a bug and stops it.
export const readCatalog = (catalogFile: unknown): FoodCatalog | DomainError => {
    try {
        return parseFoodCatalog(catalogFile);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return error;
        }
        throw error;
    }
};
