import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { NoProgram } from './noProgram';
import { ration, type Ration } from './ration';

// A food with no Program is shown on the Cat's card instead of its Ration; any other failure is a bug.
export const readRation = (cat: Cat, catalog: FoodCatalog): Ration | NoProgram => {
    try {
        return ration(cat, catalog);
    } catch (error: unknown) {
        if (error instanceof NoProgram) {
            return error;
        }
        throw error;
    }
};
