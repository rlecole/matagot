import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';
import { foodNameIn, foodOf, type FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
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

const inCatalog = <Kind extends Food['kind']>(
    catalog: FoodCatalog,
    foodId: string,
    kind: Kind,
): Extract<Food, { readonly kind: Kind }> => {
    try {
        return foodOf(catalog, foodId, kind);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            throw new FoodLeftCatalog(foodNameIn(catalog, foodId));
        }
        throw error;
    }
};

export const ration = (cat: Cat, catalog: FoodCatalog): Ration => {
    if (cat.pellets.length === 0 && cat.wetFoods.length === 0) {
        return { kind: 'no-food' };
    }
    const wetFoods = cat.wetFoods.map(({ foodId, morningQuarterCans, eveningQuarterCans }) => ({
        food: inCatalog(catalog, foodId, 'wet'),
        morningQuarterCans,
        eveningQuarterCans,
    }));
    const pellets = cat.pellets.map(({ foodId, dailyGrams }) => {
        const morningGrams = Math.round((dailyGrams * cat.morningShare) / WHOLE_PERCENT);
        return {
            food: inCatalog(catalog, foodId, 'pellets'),
            dailyGrams,
            morningGrams,
            eveningGrams: dailyGrams - morningGrams,
        };
    });
    return { kind: 'served', pellets, wetFoods };
};
