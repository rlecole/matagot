import type { Cat } from './cat';
import { DomainError } from './domainError';
import { caloriesOf, caloriesOfCans } from './foodCalories';
import { foodOf, type FoodCatalog } from './foodCatalog';
import type { StepDirection } from './stepDirection';
import { sum } from './sum';

export interface CanStep {
    readonly foodId: string;
    readonly direction: StepDirection;
}

const quarterCansOf = ({ wetFoods }: Cat, foodId: string): number =>
    sum(wetFoods.filter((wetFood) => wetFood.foodId === foodId).map(({ dailyQuarterCans }) => dailyQuarterCans));

// The Pellets give up or take back the calories the Cans add or remove, each pellet food in proportion to its own
// calories, so each keeps the same part of its grams.
const pelletsKeepingTheDay = (before: Cat, after: Cat, foodId: string, catalog: FoodCatalog): Cat['pellets'] => {
    const wetFood = foodOf(catalog, foodId, 'wet');
    const quarterCans = quarterCansOf(after, foodId) - quarterCansOf(before, foodId);
    const added = caloriesOfCans(quarterCans, wetFood);
    const pelletCalories = sum(
        before.pellets.map(({ foodId: pelletsId, dailyGrams }) =>
            caloriesOf(dailyGrams, foodOf(catalog, pelletsId, 'pellets')),
        ),
    );
    // Pellets at 0 g have no calories to give up or take back.
    if (pelletCalories === 0) {
        return before.pellets;
    }
    const kept = Math.max(0, 1 - added / pelletCalories);
    return before.pellets.map((pellets) => ({ ...pellets, dailyGrams: Math.round(pellets.dailyGrams * kept) }));
};

// A Can step keeps the Day's calories as they were just before it, the Pellets never below 0 g. A food that left
// the Food catalog has no Calorie figure: only the Cans move.
export const stepCans = (cat: Cat, { foodId, direction }: CanStep, catalog: FoodCatalog): Cat => {
    const step = direction === 'up' ? 1 : -1;
    const stepped = {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) =>
            wetFood.foodId === foodId
                ? { ...wetFood, dailyQuarterCans: Math.max(0, wetFood.dailyQuarterCans + step) }
                : wetFood,
        ),
    };
    try {
        return { ...stepped, pellets: pelletsKeepingTheDay(cat, stepped, foodId, catalog) };
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return stepped;
        }
        throw error;
    }
};

// A Can step moves the Pellets only for a Cat that eats both a Wet food and a pellet food.
export const isCanStepMovingPellets = ({ pellets, wetFoods }: Cat): boolean =>
    pellets.length > 0 && wetFoods.length > 0;
