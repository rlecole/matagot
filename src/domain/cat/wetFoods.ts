import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { startingColumn } from '@/domain/food/guideColumns';
import type { Cat } from './cat';
import { foodsOfferedToAdd } from './choicesOffered';

type WetFood = Cat['wetFoods'][number];

// A Wet food comes at no Can, served in the evening. A food not offered to the Cat (eaten already, not a Wet food) adds
// nothing.
export const addOfferedWetFood = (cat: Cat, catalog: FoodCatalog, foodId: string): Cat | undefined => {
    const food = foodsOfferedToAdd(cat, catalog, 'wet').find(({ id }) => id === foodId);
    if (food === undefined) {
        return undefined;
    }
    const added: WetFood = { foodId, ...startingColumn(food), dailyQuarterCans: 0, servingTime: 'evening' };
    return { ...cat, wetFoods: [...cat.wetFoods, added] };
};

export const removeWetFood = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    wetFoods: cat.wetFoods.filter((wetFood) => wetFood.foodId !== foodId),
});
