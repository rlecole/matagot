import type { Cat } from './cat';
import { caloriesOfDay, caloriesOfFoods, servedOnly } from './daysCalories';
import { caloriesOf } from './foodCalories';
import { DomainError } from './domainError';
import type { Food } from './food';
import { foodIn, foodOrNoneIn, type FoodCatalog } from './foodCatalog';
import { columnOf, guideGramsAt } from './guideGrams';
import { readRation } from './readRation';
import { sum } from './sum';

export interface GuideCalories {
    readonly foodId: string;
    readonly kcal: number;
    readonly isEstimate: boolean;
}

type SuggestedCalorieTarget =
    // An estimate when one of its foods' Guide calories is.
    | { readonly status: 'suggested'; readonly kcal: number; readonly isEstimate: boolean }
    // No Measured weight is recorded.
    | { readonly status: 'unweighed' }
    // One of the Cat's foods has no Feeding guide, the first one named.
    | { readonly status: 'no-guide'; readonly foodName: string }
    // The Cat has no food, or a food whose Guide calories cannot be read.
    | { readonly status: 'unavailable' };

export interface CalorieSuggestions {
    // In whole kcal. A food the guide cannot be read for is left out: one missing from the Food catalog, a Wet food
    // with no column chosen, a guide with no figure in its column.
    readonly guideCalories: readonly GuideCalories[];
    readonly target: SuggestedCalorieTarget;
}

const UNWEIGHED: CalorieSuggestions = { guideCalories: [], target: { status: 'unweighed' } };

// The food's Guide calories, unrounded.
const readingOf = (
    cat: Cat,
    catalog: FoodCatalog,
    foodId: string,
    lb: number,
    chosenColumn?: string,
): GuideCalories | undefined => {
    try {
        const food = foodIn(catalog, foodId);
        const column = columnOf(cat, food, chosenColumn);
        const reading = column === undefined ? undefined : guideGramsAt(food, column, lb);
        return (
            reading && {
                foodId,
                kcal: caloriesOf(reading.grams, food),
                isEstimate: reading.isEstimate,
            }
        );
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return undefined;
        }
        throw error;
    }
};

// 1 / Σ (the food's share of the Day's calories / its Guide calories), or the plain average while nothing is served.
const targetFrom = (cat: Cat, catalog: FoodCatalog, readings: readonly GuideCalories[]): number | undefined => {
    const ration = servedOnly(readRation(cat, catalog));
    if (ration === undefined) {
        return undefined;
    }
    const served = caloriesOfFoods(ration);
    const day = caloriesOfDay(ration);
    if (day === 0) {
        return sum(readings.map(({ kcal }) => kcal)) / readings.length;
    }
    const kcalOf = (foodId: string) => served.find((food) => food.foodId === foodId)?.kcal ?? 0;
    return 1 / sum(readings.map(({ foodId, kcal }) => kcalOf(foodId) / day / kcal));
};

const unguidedFoodOf = (cat: Cat, catalog: FoodCatalog): Food | undefined =>
    [...cat.pellets, ...cat.wetFoods]
        .map(({ foodId }) => foodOrNoneIn(catalog, foodId))
        .find((food) => food !== undefined && food.guide === undefined);

// What Royal Canin's guides give a Cat at its Measured weight: each food's Guide calories, and the Suggested calorie
// target for its mix.
export const calorieSuggestionsOf = (cat: Cat, catalog: FoodCatalog): CalorieSuggestions => {
    const lb = cat.measuredWeightLb;
    if (lb === undefined) {
        return UNWEIGHED;
    }
    const foods = [
        ...cat.pellets.map(({ foodId }) => readingOf(cat, catalog, foodId, lb)),
        ...cat.wetFoods.map(({ foodId, column }) => readingOf(cat, catalog, foodId, lb, column)),
    ];
    const readings = foods.filter((reading) => reading !== undefined);
    const guideCalories = readings.map((reading) => ({ ...reading, kcal: Math.round(reading.kcal) }));
    const unguided = unguidedFoodOf(cat, catalog);
    if (unguided !== undefined) {
        return { guideCalories, target: { status: 'no-guide', foodName: unguided.name } };
    }
    const kcal = readings.length === foods.length ? targetFrom(cat, catalog, readings) : undefined;
    return {
        guideCalories,
        target:
            kcal === undefined
                ? { status: 'unavailable' }
                : {
                      status: 'suggested',
                      kcal: Math.round(kcal),
                      isEstimate: readings.some(({ isEstimate }) => isEstimate),
                  },
    };
};
