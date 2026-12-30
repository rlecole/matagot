import type { Cat, FoodEaten } from './cat';
import { ACTIVITY_LEVELS, type Food } from './food';
import { foodOrNoneIn, type FoodCatalog } from './foodCatalog';

// A column the guide gives on every one of its rows, so the guide can be read at any Measured weight: for a guide by
// activity in the order of the Activity levels, low to high, else in the order of the Food catalog.
export const columnsOffered = ({ guide }: Food): readonly string[] => {
    if (guide === undefined) {
        return [];
    }
    const columns = guide.columns === 'activity' ? ACTIVITY_LEVELS : guide.columns;
    return columns.filter((column) => guide.rows.every(({ grams }) => Object.hasOwn(grams, column)));
};

// A guide of a single column leaves nothing to choose: its food is read in it.
export const columnsToChooseFrom = (food: Food): readonly string[] => {
    const offered = columnsOffered(food);
    return offered.length < 2 ? [] : offered;
};

// The Guide column field of a food eaten: none when it has no column.
export const columnField = (column: string | undefined): Pick<FoodEaten, 'column'> =>
    column === undefined ? {} : { column };

// A food added to a Cat starts on the first column offered; one with none, as with no Feeding guide, holds no column.
export const startingColumn = (food: Food): Pick<FoodEaten, 'column'> => columnField(columnsOffered(food)[0]);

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

export interface ColumnChoice {
    readonly column: string;
    readonly label: string;
}

// None for a food gone from the Food catalog.
export const columnChoicesOf = (catalog: FoodCatalog, foodId: string): readonly ColumnChoice[] => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined) {
        return [];
    }
    const isByActivity = food.guide?.columns === 'activity';
    return columnsToChooseFrom(food).map((column) => ({ column, label: isByActivity ? `${column} activity` : column }));
};
