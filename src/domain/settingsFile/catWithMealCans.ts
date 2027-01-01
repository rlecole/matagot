import { allOrNone } from '@/domain/allOrNone';
import type { FoodEaten } from '@/domain/cat/cat';
import { caloriesOf, caloriesOfCans } from '@/domain/calories/foodCalories';
import { foodOrNoneOf, type FoodCatalog } from '@/domain/food/foodCatalog';
import { MORNING_SHARE_STEP } from '@/domain/ration/morningShare';
import type { ServingTime } from '@/domain/ration/servingTime';
import { sum } from '@/domain/sum';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import type { CatWithActivityLevel } from './catWithActivityLevel';

interface WetFoodAtMeals extends FoodEaten {
    // Whole quarter-Cans.
    readonly morningQuarterCans: number;
    readonly eveningQuarterCans: number;
}

// A Cat as Settings files before Serving times hold it: each Wet food has its Cans at each Meal, and the Morning
// share splits only the Pellets.
export interface CatWithMealCans extends Omit<CatWithActivityLevel, 'wetFoods'> {
    readonly wetFoods: readonly WetFoodAtMeals[];
}

const servingTimeOfMeals = (morningQuarterCans: number, eveningQuarterCans: number): ServingTime => {
    if (morningQuarterCans === 0) {
        return 'evening';
    }
    return eveningQuarterCans === 0 ? 'morning' : 'both';
};

interface MealCalories {
    // Unrounded.
    readonly morning: number;
    readonly day: number;
}

// The calories of the Meals as that Morning share served them: each pellet food's morning grams were its daily grams
// x the Morning share, to the gram, a half up. None when a food has left the Food catalog or is of the other kind.
const mealCaloriesOf = (cat: CatWithMealCans, catalog: FoodCatalog): readonly MealCalories[] | undefined => {
    return allOrNone([
        ...cat.pellets.map(({ foodId, dailyGrams }) => {
            const food = foodOrNoneOf(catalog, foodId, 'pellets');
            const morningGrams = Math.round((dailyGrams * cat.morningShare) / WHOLE_PERCENT);
            return food && { morning: caloriesOf(morningGrams, food), day: caloriesOf(dailyGrams, food) };
        }),
        ...cat.wetFoods.map(({ foodId, morningQuarterCans, eveningQuarterCans }) => {
            const food = foodOrNoneOf(catalog, foodId, 'wet');
            return (
                food && {
                    morning: caloriesOfCans(morningQuarterCans, food),
                    day: caloriesOfCans(morningQuarterCans + eveningQuarterCans, food),
                }
            );
        }),
    ]);
};

// The part of the Day's calories its Meals gave in the morning, to the nearest 5%, a half up, so the bowls stay
// nearly as they were. A Cat whose Ration cannot be worked out, such as one with a food that has left the Food
// catalog, or served no calories, keeps its Morning share.
const wholeDayShareOf = (cat: CatWithMealCans, catalog: FoodCatalog): number => {
    const meals = mealCaloriesOf(cat, catalog);
    if (meals === undefined) {
        return cat.morningShare;
    }
    const morning = sum(meals.map(({ morning: kcal }) => kcal));
    const day = sum(meals.map(({ day: kcal }) => kcal));
    if (day === 0) {
        return cat.morningShare;
    }
    return Math.round((morning * WHOLE_PERCENT) / day / MORNING_SHARE_STEP) * MORNING_SHARE_STEP;
};

// Each Wet food's Cans of both Meals become its daily Cans, with the Serving time its Meals had.
export const withDailyCans = (cat: CatWithMealCans, catalog: FoodCatalog): CatWithActivityLevel => ({
    ...cat,
    morningShare: wholeDayShareOf(cat, catalog),
    wetFoods: cat.wetFoods.map(({ morningQuarterCans, eveningQuarterCans, ...wetFood }) => ({
        ...wetFood,
        dailyQuarterCans: morningQuarterCans + eveningQuarterCans,
        servingTime: servingTimeOfMeals(morningQuarterCans, eveningQuarterCans),
    })),
});
