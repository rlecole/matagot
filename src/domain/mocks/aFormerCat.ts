import type { FormerCat } from '../formerCat';

export const aFormerCat = (fields: Partial<FormerCat> = {}): FormerCat => ({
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
