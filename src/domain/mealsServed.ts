import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { FoodLeftCatalog } from './foodLeftCatalog';
import { ration, type Ration } from './ration';
import { servedAt, type ServedAtMeal } from './servedAt';

export type MealsServed =
    | {
          readonly kind: 'served';
          readonly ration: Ration;
          readonly morning: ServedAtMeal;
          readonly evening: ServedAtMeal;
      }
    // One food that has left the Food catalog leaves no Meal to draw.
    | { readonly kind: 'food-left-catalog'; readonly ration: FoodLeftCatalog };

export const mealsServed = (cat: Cat, catalog: FoodCatalog): MealsServed => {
    const given = ration(cat, catalog);
    if (given instanceof FoodLeftCatalog) {
        return { kind: 'food-left-catalog', ration: given };
    }
    return { kind: 'served', ration: given, morning: servedAt(given, 'morning'), evening: servedAt(given, 'evening') };
};
