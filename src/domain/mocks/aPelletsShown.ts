import type { PelletsShown } from '../pellets';

export const aPelletsShown = (fields: Partial<PelletsShown> = {}): PelletsShown => ({
    foodId: 'a-food',
    name: 'A food',
    dailyGrams: 0,
    servingTime: 'both',
    columnChoices: [],
    ...fields,
});
