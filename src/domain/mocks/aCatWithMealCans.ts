import type { CatWithMealCans } from '@/domain/settingsFile/catWithMealCans';
import { pelletsOf, type WithPelletsFields } from './aPellets';

export const aCatWithMealCans = ({ pellets, ...fields }: WithPelletsFields<CatWithMealCans> = {}): CatWithMealCans => ({
    id: 'cat-a',
    name: 'Cat A',
    activityLevel: 'low',
    morningShare: 50,
    wetFoods: [],
    ...fields,
    pellets: pelletsOf(pellets),
});
