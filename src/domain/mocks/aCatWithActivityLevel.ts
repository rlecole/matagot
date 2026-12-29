import type { CatWithActivityLevel } from '../catWithActivityLevel';

export const aCatWithActivityLevel = (fields: Partial<CatWithActivityLevel> = {}): CatWithActivityLevel => ({
    id: 'cat-a',
    name: 'Cat A',
    activityLevel: 'low',
    morningShare: 50,
    pellets: [],
    wetFoods: [],
    ...fields,
});
