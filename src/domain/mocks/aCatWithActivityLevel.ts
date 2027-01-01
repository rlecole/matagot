import type { CatWithActivityLevel } from '@/domain/settingsFile/catWithActivityLevel';
import { pelletsOf, type WithPelletsFields } from './aPellets';

export const aCatWithActivityLevel = ({
    pellets,
    ...fields
}: WithPelletsFields<CatWithActivityLevel> = {}): CatWithActivityLevel => ({
    id: 'cat-a',
    name: 'Cat A',
    activityLevel: 'low',
    morningShare: 50,
    wetFoods: [],
    ...fields,
    pellets: pelletsOf(pellets),
});
