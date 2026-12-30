import type { PelletsShown } from '../foodsShown';

export const aPelletsShown = (fields: Partial<PelletsShown> = {}): PelletsShown => ({
    foodId: 'a-food',
    name: 'A food',
    dailyGrams: 0,
    servingTime: 'both',
    columnChoices: [],
    ...fields,
});
