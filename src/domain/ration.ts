import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';
import { foodNameIn, foodOf, type FoodCatalog } from './foodCatalog';
import { NoProgram } from './noProgram';
import { columnOf, hasProgram } from './program';
import { WHOLE_PERCENT } from './wholePercent';

interface RationPellets {
    readonly food: Food;
    readonly dailyGrams: number;
    readonly morningGrams: number;
    readonly eveningGrams: number;
}

interface RationWetFood {
    readonly food: Extract<Food, { readonly kind: 'wet' }>;
    readonly morningQuarterCans: number;
    readonly eveningQuarterCans: number;
}

export interface ServedRation {
    readonly kind: 'served';
    readonly pellets: readonly RationPellets[];
    readonly wetFoods: readonly RationWetFood[];
}

export type Ration = { readonly kind: 'no-food' } | ServedRation;

// A food with no Program for the Cat refuses its whole Ration, though no amount is worked out from it.
const withProgram = <Kind extends Food['kind']>(
    cat: Cat,
    catalog: FoodCatalog,
    foodId: string,
    kind: Kind,
    chosenColumn?: string,
): Extract<Food, { readonly kind: Kind }> => {
    try {
        const food = foodOf(catalog, foodId, kind);
        if (!hasProgram(food, cat.referenceWeightLb, columnOf(cat, food, chosenColumn))) {
            throw new NoProgram(foodNameIn(catalog, foodId));
        }
        return food;
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            throw new NoProgram(foodNameIn(catalog, foodId));
        }
        throw error;
    }
};

export const ration = (cat: Cat, catalog: FoodCatalog): Ration => {
    if (cat.pellets.length === 0 && cat.wetFoods.length === 0) {
        return { kind: 'no-food' };
    }
    const wetFoods = cat.wetFoods.map(({ foodId, column, morningQuarterCans, eveningQuarterCans }) => ({
        food: withProgram(cat, catalog, foodId, 'wet', column),
        morningQuarterCans,
        eveningQuarterCans,
    }));
    const pellets = cat.pellets.map(({ foodId, dailyGrams }) => {
        const morningGrams = Math.round((dailyGrams * cat.morningShare) / WHOLE_PERCENT);
        return {
            food: withProgram(cat, catalog, foodId, 'pellets'),
            dailyGrams,
            morningGrams,
            eveningGrams: dailyGrams - morningGrams,
        };
    });
    return { kind: 'served', pellets, wetFoods };
};
