import type { Cat } from '@/domain/cat/cat';
import { type Food, QUARTERS_PER_CAN } from '@/domain/food/food';
import { caloriesOf, caloriesOfCans, GRAMS_PER_KG } from '@/domain/calories/foodCalories';
import { foodNameIn, foodOrNoneOf, type FoodCatalog } from '@/domain/food/foodCatalog';
import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { sum } from '@/domain/sum';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import {
    isAtBothMeals,
    isServedAtMorningOnly,
    morningPartOf,
    morningQuarterCansOf,
    type ServingTime,
} from './servingTime';

export interface RationPellets {
    readonly food: Food;
    readonly dailyGrams: number;
    readonly morningGrams: number;
    readonly eveningGrams: number;
    readonly servingTime: ServingTime;
}

export interface RationWetFood {
    readonly food: Extract<Food, { readonly kind: 'wet' }>;
    readonly dailyQuarterCans: number;
    // The evening gets the rest of the day's quarter-Cans.
    readonly morningQuarterCans: number;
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
): Extract<Food, { readonly kind: Kind }> | FoodLeftCatalog =>
    foodOrNoneOf(catalog, foodId, kind) ?? new FoodLeftCatalog(foodNameIn(catalog, foodId));

// A whole number of these for whole grams and whole quarter-Cans, as Calorie figures are whole kcal per kg: the split
// then works on exact values, so that an exact half gram stays a half and rounds up.
const UNITS_PER_KCAL = GRAMS_PER_KG * QUARTERS_PER_CAN;
const inUnits = (kcal: number): number => Math.round(kcal * UNITS_PER_KCAL);

interface PelletUnits {
    readonly morning: number;
    readonly day: number;
}

type DailyPellets = Pick<RationPellets, 'food' | 'dailyGrams' | 'servingTime'>;

const unitsOfPellets = (pellets: readonly DailyPellets[]): number =>
    sum(pellets.map(({ food, dailyGrams }) => inUnits(caloriesOf(dailyGrams, food))));

// The calories of the pellet foods at both Meals, in the morning and over the day: the morning's part of the Day's
// calories once the foods whose Meal is fixed are placed, never below none nor above all.
const pelletUnitsOf = (
    morningShare: number,
    pellets: readonly DailyPellets[],
    wetFoods: readonly RationWetFood[],
): PelletUnits => {
    const dayUnits =
        unitsOfPellets(pellets) +
        sum(wetFoods.map(({ food, dailyQuarterCans }) => inUnits(caloriesOfCans(dailyQuarterCans, food))));
    const morningFixedUnits =
        unitsOfPellets(pellets.filter(isServedAtMorningOnly)) +
        sum(wetFoods.map(({ food, morningQuarterCans }) => inUnits(caloriesOfCans(morningQuarterCans, food))));
    // In hundredths, as the Morning share is in whole percents.
    const morning = dayUnits * morningShare - morningFixedUnits * WHOLE_PERCENT;
    const day = unitsOfPellets(pellets.filter(isAtBothMeals)) * WHOLE_PERCENT;
    return { morning: Math.min(Math.max(morning, 0), day), day };
};

const morningGramsOf = ({ dailyGrams, servingTime }: DailyPellets, units: PelletUnits): number =>
    // Pellets at 0 g have nothing to split.
    morningPartOf(servingTime, dailyGrams, () =>
        units.day === 0 ? 0 : Math.round((dailyGrams * units.morning) / units.day),
    );

export const rationOf = (cat: Cat, catalog: FoodCatalog): Ration | FoodLeftCatalog => {
    if (cat.pellets.length === 0 && cat.wetFoods.length === 0) {
        return { kind: 'no-food' };
    }
    const wetFoods: RationWetFood[] = [];
    for (const wetFood of cat.wetFoods) {
        const food = inCatalog(catalog, wetFood.foodId, 'wet');
        if (food instanceof FoodLeftCatalog) {
            return food;
        }
        const { dailyQuarterCans } = wetFood;
        wetFoods.push({ food, dailyQuarterCans, morningQuarterCans: morningQuarterCansOf(wetFood, cat.morningShare) });
    }
    const daily: DailyPellets[] = [];
    for (const { foodId, dailyGrams, servingTime } of cat.pellets) {
        const food = inCatalog(catalog, foodId, 'pellets');
        if (food instanceof FoodLeftCatalog) {
            return food;
        }
        daily.push({ food, dailyGrams, servingTime });
    }
    const pelletUnits = pelletUnitsOf(cat.morningShare, daily, wetFoods);
    const pellets = daily.map((pellets) => {
        const morningGrams = morningGramsOf(pellets, pelletUnits);
        return {
            food: pellets.food,
            dailyGrams: pellets.dailyGrams,
            morningGrams,
            eveningGrams: pellets.dailyGrams - morningGrams,
            servingTime: pellets.servingTime,
        };
    });
    return { kind: 'served', pellets, wetFoods };
};
