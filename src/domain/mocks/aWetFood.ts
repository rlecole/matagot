import type { Cat } from '../cat';

export const aWetFood = (fields: Partial<Cat['wetFoods'][number]> = {}): Cat['wetFoods'][number] => ({
    foodId: 'a-wet-food',
    dailyQuarterCans: 0,
    servingTime: 'evening',
    ...fields,
});
