import { allOrNone } from '@/domain/allOrNone';
import { caloriesOf, caloriesOfCans } from '@/domain/calories/foodCalories';
import { foodOrNoneOf, type FoodCatalog } from '@/domain/food/foodCatalog';
import { sum } from '@/domain/sum';
import type { StepDirection } from './stepDirection';
import type { Cat } from './cat';

export interface CanStep {
    readonly foodId: string;
    readonly direction: StepDirection;
}

const quarterCansOf = ({ wetFoods }: Cat, foodId: string): number =>
    sum(wetFoods.filter((wetFood) => wetFood.foodId === foodId).map(({ dailyQuarterCans }) => dailyQuarterCans));

// The Pellets give up or take back the calories the Cans add or remove, each pellet food in proportion to its own
// calories, so each keeps the same part of its grams. A food that left the Food catalog has no Calorie figure: the
// Pellets stay as they are.
const pelletsKeepingTheDay = (before: Cat, after: Cat, foodId: string, catalog: FoodCatalog): Cat['pellets'] => {
    const wetFood = foodOrNoneOf(catalog, foodId, 'wet');
    const caloriesOfEach = allOrNone(
        before.pellets.map(({ foodId: pelletsId, dailyGrams }) => {
            const pellets = foodOrNoneOf(catalog, pelletsId, 'pellets');
            return pellets && caloriesOf(dailyGrams, pellets);
        }),
    );
    if (wetFood === undefined || caloriesOfEach === undefined) {
        return before.pellets;
    }
    const quarterCans = quarterCansOf(after, foodId) - quarterCansOf(before, foodId);
    const added = caloriesOfCans(quarterCans, wetFood);
    const pelletCalories = sum(caloriesOfEach);
    // Pellets at 0 g have no calories to give up or take back.
    if (pelletCalories === 0) {
        return before.pellets;
    }
    const kept = Math.max(0, 1 - added / pelletCalories);
    return before.pellets.map((pellets) => ({ ...pellets, dailyGrams: Math.round(pellets.dailyGrams * kept) }));
};

// A Can step keeps the Day's calories as they were just before it, the Pellets never below 0 g.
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
    return { ...stepped, pellets: pelletsKeepingTheDay(cat, stepped, foodId, catalog) };
};

export const doesCatEatWetFoodAndPellets = ({ pellets, wetFoods }: Cat): boolean =>
    pellets.length > 0 && wetFoods.length > 0;
