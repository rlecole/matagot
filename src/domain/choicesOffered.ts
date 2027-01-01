import { allOrNone } from './allOrNone';
import type { Cat } from './cat';
import type { Food } from './food/food';
import { foodOrNoneOf, type FoodCatalog } from './food/foodCatalog';

const foodsEaten = (cat: Cat, catalog: FoodCatalog): readonly Food[] | undefined =>
    allOrNone([
        ...cat.pellets.map(({ foodId }) => foodOrNoneOf(catalog, foodId, 'pellets')),
        ...cat.wetFoods.map(({ foodId }) => foodOrNoneOf(catalog, foodId, 'wet')),
    ]);

// A Cat with a food that left the Food catalog, or that it lists under the other kind, is offered nothing new: its
// card already shows the error.
export const foodsOfferedToAdd = (cat: Cat, catalog: FoodCatalog, kind: Food['kind']): readonly Food[] => {
    const eaten = foodsEaten(cat, catalog);
    if (eaten === undefined) {
        return [];
    }
    const eatenIds = new Set(eaten.map(({ id }) => id));
    return catalog.filter((food) => food.kind === kind && !eatenIds.has(food.id));
};
