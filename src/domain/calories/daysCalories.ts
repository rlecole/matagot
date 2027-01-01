import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { rationOf, type Ration, type ServedRation } from '@/domain/ration/ration';
import { sum } from '@/domain/sum';
import { caloriesOfFoods } from './foodCalories';

// Counted on the grams served, so the figure is the day as it is on the tiles.
export const unroundedDaysCalories = (ration: ServedRation): number =>
    sum(caloriesOfFoods(ration).map(({ kcal }) => kcal));

export const daysCalories = (ration: ServedRation): number => Math.round(unroundedDaysCalories(ration));

// None when nothing is served: the Cat has no food, or a food that has left the Food catalog.
export const servedOnly = (ration: Ration | FoodLeftCatalog): ServedRation | undefined =>
    ration instanceof FoodLeftCatalog || ration.kind === 'no-food' ? undefined : ration;

// None for a Cat served nothing.
export const daysCaloriesServed = (cat: Cat, catalog: FoodCatalog): number | undefined => {
    const ration = servedOnly(rationOf(cat, catalog));
    return ration && daysCalories(ration);
};
