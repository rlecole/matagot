import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { NoProgram } from './noProgram';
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
    // One food with no Program leaves no Meal to draw.
    | { readonly kind: 'no-program'; readonly problem: NoProgram };

export const mealsServed = (cat: Cat, catalog: FoodCatalog): MealsServed => {
    const ration = readRation(cat, catalog);
    if (ration instanceof NoProgram) {
        return { kind: 'no-program', problem: ration };
    }
    return { kind: 'served', ration, morning: servedAt(ration, 'morning'), evening: servedAt(ration, 'evening') };
};
