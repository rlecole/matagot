import type { Cat } from './cat';
import { caloriesOfFoods } from './foodCalories';
import type { FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import { ration, type Ration, type ServedRation } from './ration';
import { sum } from './sum';

// Counted on the grams served, so the figure is the day as it is on the tiles.
export const unroundedDaysCalories = (ration: ServedRation): number =>
    sum(caloriesOfFoods(ration).map(({ kcal }) => kcal));

export const daysCalories = (ration: ServedRation): number => Math.round(unroundedDaysCalories(ration));

// None when nothing is served: the Cat has no food, or a food that has left the Food catalog.
export const servedOnly = (given: Ration | FoodLeftCatalog): ServedRation | undefined =>
    given instanceof FoodLeftCatalog || given.kind === 'no-food' ? undefined : given;

// None for a Cat served nothing.
export const daysCaloriesServed = (cat: Cat, catalog: FoodCatalog): number | undefined => {
    const served = servedOnly(ration(cat, catalog));
    return served && daysCalories(served);
};
