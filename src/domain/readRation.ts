import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import { ration, type Ration } from './ration';

// A food that has left the Food catalog is shown on the Cat's card instead of its Ration; any other failure is a bug.
export const readRation = (cat: Cat, catalog: FoodCatalog): Ration | FoodLeftCatalog => {
    try {
        return ration(cat, catalog);
    } catch (error: unknown) {
        if (error instanceof FoodLeftCatalog) {
            return error;
        }
        throw error;
    }
};
