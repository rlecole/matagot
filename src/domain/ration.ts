import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';
import { caloriesOf, caloriesOfCans } from './foodCalories';
import { foodNameIn, foodOf, type FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import { morningQuarterCansOf } from './servingTime';
import { WHOLE_PERCENT } from './wholePercent';

interface RationPellets {
    readonly food: Food;
    readonly dailyGrams: number;
    readonly morningGrams: number;
    readonly eveningGrams: number;
}

interface RationWetFood {
    readonly food: Extract<Food, { readonly kind: 'wet' }>;
    readonly dailyQuarterCans: number;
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

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

// The part of the Pellets' calories given in the morning: the morning's part of the Day's calories once its Wet food
// is placed, never below none nor above all. Worked out in one division, so that an exact half gram stays a half.
const morningPartOfPellets = (
    morningShare: number,
    pellets: readonly Pick<RationPellets, 'food' | 'dailyGrams'>[],
    wetFoods: readonly RationWetFood[],
): number => {
    const pelletCalories = sum(pellets.map(({ food, dailyGrams }) => caloriesOf(dailyGrams, food)));
    // Pellets at 0 g have nothing to split.
    if (pelletCalories === 0) {
        return 0;
    }
    const dayCalories =
        pelletCalories + sum(wetFoods.map(({ food, dailyQuarterCans }) => caloriesOfCans(dailyQuarterCans, food)));
    const morningWetCalories = sum(
        wetFoods.map(({ food, morningQuarterCans }) => caloriesOfCans(morningQuarterCans, food)),
    );
    // In hundredths of a kcal, as the Morning share is in whole percents.
    const morningPellets = dayCalories * morningShare - morningWetCalories * WHOLE_PERCENT;
    const allPellets = pelletCalories * WHOLE_PERCENT;
    return Math.min(Math.max(morningPellets, 0), allPellets) / allPellets;
};

export const ration = (cat: Cat, catalog: FoodCatalog): Ration => {
    if (cat.pellets.length === 0 && cat.wetFoods.length === 0) {
        return { kind: 'no-food' };
    }
    const wetFoods = cat.wetFoods.map((wetFood) => {
        const morningQuarterCans = morningQuarterCansOf(wetFood, cat.morningShare);
        return {
            food: inCatalog(catalog, wetFood.foodId, 'wet'),
            dailyQuarterCans: wetFood.dailyQuarterCans,
            morningQuarterCans,
            eveningQuarterCans: wetFood.dailyQuarterCans - morningQuarterCans,
        };
    });
    const daily = cat.pellets.map(({ foodId, dailyGrams }) => ({
        food: inCatalog(catalog, foodId, 'pellets'),
        dailyGrams,
    }));
    const morningPart = morningPartOfPellets(cat.morningShare, daily, wetFoods);
    const pellets = daily.map(({ food, dailyGrams }) => {
        const morningGrams = Math.round(dailyGrams * morningPart);
        return { food, dailyGrams, morningGrams, eveningGrams: dailyGrams - morningGrams };
    });
    return { kind: 'served', pellets, wetFoods };
};
