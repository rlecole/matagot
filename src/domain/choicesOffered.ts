import type { Cat } from './cat';
import type { Food } from './food';
import { foodOf, type FoodCatalog } from './foodCatalog';

// A food that left the Food catalog, or is listed under the other kind, is refused, naming it.
const foodsEaten = (cat: Cat, catalog: FoodCatalog): readonly Food[] => [
    ...cat.pellets.map(({ foodId }) => foodOf(catalog, foodId, 'pellets')),
    ...cat.wetFoods.map(({ foodId }) => foodOf(catalog, foodId, 'wet')),
];

export const foodsOfferedToAdd = (cat: Cat, catalog: FoodCatalog, kind: Food['kind']): readonly Food[] => {
    const eatenIds = new Set(foodsEaten(cat, catalog).map(({ id }) => id));
    return catalog.filter((food) => food.kind === kind && !eatenIds.has(food.id));
};
