import type { Cat } from '../cat';

export const aCat = (fields: Partial<Cat> = {}): Cat => ({
    id: 'cat-a',
    name: 'Cat A',
    activityLevel: 'low',
    morningShare: 50,
    pellets: [],
    wetFoods: [],
    ...fields,
});
