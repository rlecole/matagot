import type { Cat } from './cat';
import { columnsOffered, startingColumn } from './choicesOffered';
import type { ActivityLevel } from './food';
import { foodOrNoneIn, type FoodCatalog } from './foodCatalog';

// A Cat as the Settings files before format 6 hold it: one Activity level for all its foods whose guide is by
// activity. Its Pellets are read with no Guide column.
export interface CatWithActivityLevel extends Cat {
    readonly activityLevel: ActivityLevel;
}

interface FoodEaten {
    readonly foodId: string;
    readonly column?: string;
}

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
    const held = food.guide?.columns === 'activity' ? level : column;
    return held !== undefined && columnsOffered(food).includes(held) ? held : startingColumn(food).column;
};

const withColumn = <Eaten extends FoodEaten>({ column: replaced, ...eaten }: Eaten, column: string | undefined) =>
    column === undefined ? eaten : { ...eaten, column };

// Each food gets its own Guide column, and the Activity level goes. A food gone from the Food catalog is left as it is.
export const withGuideColumns = (
    { activityLevel: level, ...cat }: CatWithActivityLevel,
    catalog: FoodCatalog,
): Cat => ({
    ...cat,
    pellets: cat.pellets.map((food) => withColumn(food, convertedColumn(level, catalog, food))),
    wetFoods: cat.wetFoods.map((food) => withColumn(food, convertedColumn(level, catalog, food))),
});

// Each food holds a column its guide gives on every row, and a food with none offered holds none. A food gone from
// the Food catalog has no guide to hold a column against.
export const holdsColumnsOffered = ({ pellets, wetFoods }: Cat, catalog: FoodCatalog): boolean =>
    [...pellets, ...wetFoods].every(({ foodId, column }) => {
        const food = foodOrNoneIn(catalog, foodId);
        if (food === undefined) {
            return true;
        }
        const offered = columnsOffered(food);
        return column === undefined ? offered.length === 0 : offered.includes(column);
    });

// A column the food's guide does not offer, or a food gone from the Food catalog, changes nothing.
export const chooseColumn = (cat: Cat, catalog: FoodCatalog, foodId: string, column: string): Cat | undefined => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined || !columnsOffered(food).includes(column)) {
        return undefined;
    }
    const chosen = <Eaten extends FoodEaten>(eaten: Eaten): Eaten =>
        eaten.foodId === foodId ? { ...eaten, column } : eaten;
    return { ...cat, pellets: cat.pellets.map(chosen), wetFoods: cat.wetFoods.map(chosen) };
};

export interface GuideColumnsShown {
    readonly isByActivity: boolean;
    // None for a food with no Feeding guide or gone from the Food catalog.
    readonly offered: readonly string[];
}

export const guideColumnsShown = (catalog: FoodCatalog, foodId: string): GuideColumnsShown => {
    const food = foodOrNoneIn(catalog, foodId);
    return {
        isByActivity: food?.guide?.columns === 'activity',
        offered: food === undefined ? [] : columnsOffered(food),
    };
};
