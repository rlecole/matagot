import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import { DomainError } from './domainError';
import { foodOf, type FoodCatalog } from './foodCatalog';
import { columnOf, programOf } from './program';
import { WHOLE_PERCENT } from './wholePercent';

// A Cat as Settings files of formats 1 and 2 hold it: its Pellets came from a Portion size, a whole percent of its
// Programs for the whole day, and Shares, whole percents of the Pellets adding up to 100.
export interface FormerCat {
    readonly id: string;
    readonly name: string;
    readonly referenceWeightLb: number;
    readonly measuredWeightLb?: number;
    readonly activityLevel: Cat['activityLevel'];
    readonly portionSize: number;
    readonly morningShare: number;
    readonly calorieTarget?: number;
    readonly pellets: readonly { readonly foodId: string; readonly share: number }[];
    readonly wetFoods: Cat['wetFoods'];
}

const gramsFromPrograms = (cat: FormerCat, catalog: FoodCatalog): Cat['pellets'] => {
    const wetPart = cat.wetFoods.reduce((sum, { foodId, column, morningQuarterCans, eveningQuarterCans }) => {
        const food = foodOf(catalog, foodId, 'wet');
        const program = programOf(food, cat.referenceWeightLb, columnOf(cat, food, column));
        return sum + ((morningQuarterCans + eveningQuarterCans) * food.canGrams) / QUARTERS_PER_CAN / program;
    }, 0);
    const leftForPellets = Math.max(cat.portionSize / WHOLE_PERCENT - wetPart, 0);
    return cat.pellets.map(({ foodId, share }) => {
        const food = foodOf(catalog, foodId, 'pellets');
        const program = programOf(food, cat.referenceWeightLb, columnOf(cat, food));
        return { foodId, dailyGrams: Math.round((program * leftForPellets * share) / WHOLE_PERCENT) };
    });
};

// The daily grams of each pellet food that the former Ration gave, so the bowls stay as they were. A Cat whose
// Ration could not be worked out, a food with no Program, gets 0 g of each.
export const formerDailyGrams = (cat: FormerCat, catalog: FoodCatalog): Cat['pellets'] => {
    try {
        return gramsFromPrograms(cat, catalog);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return cat.pellets.map(({ foodId }) => ({ foodId, dailyGrams: 0 }));
        }
        throw error;
    }
};
