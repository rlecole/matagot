import type { Cat, FoodEaten } from '@/domain/cat/cat';
import type { ActivityLevel, Food } from '@/domain/food/food';
import { foodOrNoneIn, type FoodCatalog } from '@/domain/food/foodCatalog';
import { columnField, columnsOffered, startingColumn } from '@/domain/food/guideColumns';

// A Cat as the Settings files before format 6 hold it: one Activity level for all its foods whose guide is by
// activity. Its Pellets are read with no Guide column.
export interface CatWithActivityLevel extends Cat {
    readonly activityLevel: ActivityLevel;
}

// The Cat's Activity level for a food whose guide is by activity, else the column the food holds.
export const columnHeld = (level: ActivityLevel, food: Food, column?: string): string | undefined =>
    food.guide?.columns === 'activity' ? level : column;

// The column held when the guide gives it on every row, else the first column offered. The column held by a food
// whose guide is by activity is the Cat's Activity level. A food with no column offered has none.
const convertedColumn = (
    level: ActivityLevel,
    catalog: FoodCatalog,
    { foodId, column }: FoodEaten,
): string | undefined => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined) {
        return column;
    }
    const held = columnHeld(level, food, column);
    return held !== undefined && columnsOffered(food).includes(held) ? held : startingColumn(food).column;
};

const withColumn = <Eaten extends FoodEaten>({ column: replaced, ...eaten }: Eaten, column: string | undefined) => ({
    ...eaten,
    ...columnField(column),
});

// Each food gets its own Guide column, and the Activity level goes. A food gone from the Food catalog is left as it is.
export const withGuideColumns = (
    { activityLevel: level, ...cat }: CatWithActivityLevel,
    catalog: FoodCatalog,
): Cat => ({
    ...cat,
    pellets: cat.pellets.map((food) => withColumn(food, convertedColumn(level, catalog, food))),
    wetFoods: cat.wetFoods.map((food) => withColumn(food, convertedColumn(level, catalog, food))),
});
