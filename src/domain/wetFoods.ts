import type { Cat } from './cat';
import { foodsOfferedToAdd, startingColumn } from './choicesOffered';
import { foodNameIn, type FoodCatalog } from './foodCatalog';
import { type GuideColumnsShown, guideColumnsShown } from './guideColumns';
import { servingTimeIn } from './servingTime';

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

// Any other value than a Serving time changes nothing.
export const chooseServingTime = (cat: Cat, foodId: string, value: string): Cat | undefined => {
    const servingTime = servingTimeIn(value);
    if (servingTime === undefined) {
        return undefined;
    }
    return {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) => (wetFood.foodId === foodId ? { ...wetFood, servingTime } : wetFood)),
    };
};

export interface WetFoodShown extends WetFood {
    readonly name: string;
    readonly guideColumns: GuideColumnsShown;
}

// A food that left the Food catalog goes by its identifier.
export const wetFoodsShown = ({ wetFoods }: Cat, catalog: FoodCatalog): readonly WetFoodShown[] =>
    wetFoods.map((wetFood) => ({
        ...wetFood,
        name: foodNameIn(catalog, wetFood.foodId),
        guideColumns: guideColumnsShown(catalog, wetFood.foodId),
    }));
