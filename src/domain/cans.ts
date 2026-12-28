import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import { caloriesOf } from './daysCalories';
import { DomainError } from './domainError';
import { foodOf, type FoodCatalog } from './foodCatalog';
import type { Meal } from './servedAt';
import type { StepDirection } from './stepDirection';

export const QUARTER_CANS_FIELD = { morning: 'morningQuarterCans', evening: 'eveningQuarterCans' } as const;

export interface CanStep {
    readonly foodId: string;
    readonly meal: Meal;
    readonly direction: StepDirection;
}

const quarterCansOf = ({ wetFoods }: Cat, foodId: string): number =>
    wetFoods
        .filter((wetFood) => wetFood.foodId === foodId)
        .reduce((sum, { morningQuarterCans, eveningQuarterCans }) => sum + morningQuarterCans + eveningQuarterCans, 0);

// The Pellets give up or take back the calories the Cans add or remove, each pellet food in proportion to its own
// calories, so each keeps the same part of its grams.
const pelletsKeepingTheDay = (before: Cat, after: Cat, foodId: string, catalog: FoodCatalog): Cat['pellets'] => {
    const wetFood = foodOf(catalog, foodId, 'wet');
    const quarterCans = quarterCansOf(after, foodId) - quarterCansOf(before, foodId);
    const added = caloriesOf((quarterCans * wetFood.canGrams) / QUARTERS_PER_CAN, wetFood);
    const pelletCalories = before.pellets.reduce(
        (sum, { foodId: pelletsId, dailyGrams }) => sum + caloriesOf(dailyGrams, foodOf(catalog, pelletsId, 'pellets')),
        0,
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
export const stepCans = (cat: Cat, { foodId, meal, direction }: CanStep, catalog: FoodCatalog): Cat => {
    const field = QUARTER_CANS_FIELD[meal];
    const step = direction === 'up' ? 1 : -1;
    const stepped = {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) =>
            wetFood.foodId === foodId ? { ...wetFood, [field]: Math.max(0, wetFood[field] + step) } : wetFood,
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
