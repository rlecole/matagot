import type { Cat } from '../cat';

export const aCat = (fields: Partial<Cat> = {}): Cat => ({
    id: 'cat-a',
    name: 'Cat A',
    referenceWeightLb: 11,
    activityLevel: 'low',
    portionSize: 100,
    morningShare: 50,
    pellets: [],
    wetFoods: [],
    ...fields,
});
