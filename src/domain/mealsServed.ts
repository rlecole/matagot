import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import type { Ration } from './ration';
import { readRation } from './readRation';
import { servedAt, type ServedAtMeal } from './servedAt';

export type MealsServed =
    | {
          readonly kind: 'served';
          readonly ration: Ration;
          readonly morning: ServedAtMeal;
          readonly evening: ServedAtMeal;
      }
    // One food that has left the Food catalog leaves no Meal to draw.
    | { readonly kind: 'food-left-catalog'; readonly problem: FoodLeftCatalog };

export const mealsServed = (cat: Cat, catalog: FoodCatalog): MealsServed => {
    const ration = readRation(cat, catalog);
    if (ration instanceof FoodLeftCatalog) {
        return { kind: 'food-left-catalog', problem: ration };
    }
    return { kind: 'served', ration, morning: servedAt(ration, 'morning'), evening: servedAt(ration, 'evening') };
};
