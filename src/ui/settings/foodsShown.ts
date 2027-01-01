import type { Cat, FoodEaten } from '@/domain/cat/cat';
import { foodNameIn, type FoodCatalog } from '@/domain/food/foodCatalog';
import { type ColumnChoice, columnChoicesOf } from './columnChoices';

interface FoodShown {
    readonly name: string;
    readonly columnChoices: readonly ColumnChoice[];
}

export type PelletsShown = Cat['pellets'][number] & FoodShown;
export type WetFoodShown = Cat['wetFoods'][number] & FoodShown;

// A food that left the Food catalog goes by its identifier.
const foodsShown = <Eaten extends FoodEaten>(
    foods: readonly Eaten[],
    catalog: FoodCatalog,
): readonly (Eaten & FoodShown)[] =>
    foods.map((food) => ({
        ...food,
        name: foodNameIn(catalog, food.foodId),
        columnChoices: columnChoicesOf(catalog, food.foodId),
    }));

export const pelletsShown = ({ pellets }: Cat, catalog: FoodCatalog): readonly PelletsShown[] =>
    foodsShown(pellets, catalog);

export const wetFoodsShown = ({ wetFoods }: Cat, catalog: FoodCatalog): readonly WetFoodShown[] =>
    foodsShown(wetFoods, catalog);
