import type { Cat } from './cat';
import type { Meal } from './servedAt';
import type { StepDirection } from './stepDirection';

export const QUARTER_CANS_FIELD = { morning: 'morningQuarterCans', evening: 'eveningQuarterCans' } as const;

export const stepCans = (cat: Cat, foodId: string, meal: Meal, direction: StepDirection): Cat => {
    const field = QUARTER_CANS_FIELD[meal];
    const step = direction === 'up' ? 1 : -1;
    return {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) =>
            wetFood.foodId === foodId ? { ...wetFood, [field]: Math.max(0, wetFood[field] + step) } : wetFood,
        ),
    };
};
