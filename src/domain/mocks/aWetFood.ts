import type { Cat } from '../cat';

export const aWetFood = (fields: Partial<Cat['wetFoods'][number]> = {}): Cat['wetFoods'][number] => ({
    foodId: 'a-wet-food',
    morningQuarterCans: 0,
    eveningQuarterCans: 0,
    ...fields,
});
