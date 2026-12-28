import type { CatWithMealCans } from '../catWithMealCans';

export const aCatWithMealCans = (fields: Partial<CatWithMealCans> = {}): CatWithMealCans => ({
    id: 'cat-a',
    name: 'Cat A',
    activityLevel: 'low',
    morningShare: 50,
    pellets: [],
    wetFoods: [],
    ...fields,
});
