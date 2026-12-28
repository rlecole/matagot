import { QUARTERS_PER_CAN } from './canAmount';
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

// A whole number of these for whole grams and whole quarter-Cans, as Calorie figures are whole kcal per kg: the split
// then works on exact values, so that an exact half gram stays a half and rounds up.
const UNITS_PER_KCAL = 1000 * QUARTERS_PER_CAN;
const inUnits = (kcal: number): number => Math.round(kcal * UNITS_PER_KCAL);

interface PelletUnits {
    readonly morning: number;
    readonly day: number;
}

// The Pellets' calories in the morning and over the day: the morning's part of the Day's calories once its Wet food is
// placed, never below none nor above all.
const pelletUnitsOf = (
    morningShare: number,
    pellets: readonly Pick<RationPellets, 'food' | 'dailyGrams'>[],
    wetFoods: readonly RationWetFood[],
): PelletUnits => {
    const pelletUnits = sum(pellets.map(({ food, dailyGrams }) => inUnits(caloriesOf(dailyGrams, food))));
    const dayUnits =
        pelletUnits +
        sum(wetFoods.map(({ food, dailyQuarterCans }) => inUnits(caloriesOfCans(dailyQuarterCans, food))));
    const morningWetUnits = sum(
        wetFoods.map(({ food, morningQuarterCans }) => inUnits(caloriesOfCans(morningQuarterCans, food))),
    );
    // In hundredths, as the Morning share is in whole percents.
    const morning = dayUnits * morningShare - morningWetUnits * WHOLE_PERCENT;
    const day = pelletUnits * WHOLE_PERCENT;
    return { morning: Math.min(Math.max(morning, 0), day), day };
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
    const pelletUnits = pelletUnitsOf(cat.morningShare, daily, wetFoods);
    const pellets = daily.map(({ food, dailyGrams }) => {
        // Pellets at 0 g have nothing to split.
        const morningGrams =
            pelletUnits.day === 0 ? 0 : Math.round((dailyGrams * pelletUnits.morning) / pelletUnits.day);
        return { food, dailyGrams, morningGrams, eveningGrams: dailyGrams - morningGrams };
    });
    return { kind: 'served', pellets, wetFoods };
};
