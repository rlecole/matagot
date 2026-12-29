import type { Cat } from './cat';
import { columnsOffered } from './choicesOffered';
import { foodOrNoneIn, type FoodCatalog } from './foodCatalog';

interface FoodEaten {
    readonly foodId: string;
    readonly column?: string;
}

// The column held when the guide gives it on every row, else the first of its guide. The column held by a food
// whose guide is by activity is the Cat's Activity level. A food with no column offered has none.
const convertedColumn = (cat: Cat, catalog: FoodCatalog, { foodId, column }: FoodEaten): string | undefined => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined) {
        return column;
    }
    const offered = columnsOffered(food);
    const held = food.guide?.columns === 'activity' ? cat.activityLevel : column;
    return held !== undefined && offered.includes(held) ? held : offered[0];
};

const withColumn = <Eaten extends FoodEaten>({ column: replaced, ...eaten }: Eaten, column: string | undefined) =>
    column === undefined ? eaten : { ...eaten, column };

// Each food of a Cat of a format with one Activity level for all its foods gets its own Guide column. A food gone
// from the Food catalog is left as it is.
export const withGuideColumns = (cat: Cat, catalog: FoodCatalog): Cat => ({
    ...cat,
    pellets: cat.pellets.map((food) => withColumn(food, convertedColumn(cat, catalog, food))),
    wetFoods: cat.wetFoods.map((food) => withColumn(food, convertedColumn(cat, catalog, food))),
});
