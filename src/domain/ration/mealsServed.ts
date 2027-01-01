import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { rationOf, type Ration } from './ration';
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
    const ration = rationOf(cat, catalog);
    if (ration instanceof FoodLeftCatalog) {
        return { kind: 'food-left-catalog', ration };
    }
    return { kind: 'served', ration, morning: servedAt(ration, 'morning'), evening: servedAt(ration, 'evening') };
};
