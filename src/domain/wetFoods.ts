import type { Cat } from './cat';
import { foodsOfferedToAdd } from './choicesOffered';
import { foodNameIn, type FoodCatalog } from './foodCatalog';
import { hasProgram } from './program';

type WetFood = Cat['wetFoods'][number];

// A food whose guide is not by activity comes with the first of its columns that gives the Cat a Program.
// A food not offered to the Cat (eaten already, with no Program, not a Wet food) adds nothing.
export const addOfferedWetFood = (cat: Cat, catalog: FoodCatalog, foodId: string): Cat | undefined => {
    const food = foodsOfferedToAdd(cat, catalog, 'wet').find(({ id }) => id === foodId);
    if (food === undefined) {
        return undefined;
    }
    const { columns } = food.guide;
    const column =
        columns === 'activity' ? undefined : columns.find((name) => hasProgram(food, cat.referenceWeightLb, name));
    const added: WetFood = { foodId, ...(column && { column }), morningQuarterCans: 0, eveningQuarterCans: 0 };
    return { ...cat, wetFoods: [...cat.wetFoods, added] };
};

export const removeWetFood = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    wetFoods: cat.wetFoods.filter((wetFood) => wetFood.foodId !== foodId),
});

// None for a guide organised by Activity level, or a food that left the Food catalog.
const namedColumnsOf = (catalog: FoodCatalog, foodId: string): readonly string[] | undefined => {
    const columns = catalog.find(({ id }) => id === foodId)?.guide.columns;
    return typeof columns === 'object' ? columns : undefined;
};

export const chooseColumn = (cat: Cat, catalog: FoodCatalog, foodId: string, column: string): Cat | undefined => {
    if (!namedColumnsOf(catalog, foodId)?.includes(column)) {
        return undefined;
    }
    return {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) => (wetFood.foodId === foodId ? { ...wetFood, column } : wetFood)),
    };
};

export interface WetFoodShown extends WetFood {
    readonly name: string;
    // The guide's own column names, given only when its guide is not organised by Activity level.
    readonly columns?: readonly string[];
    // A column held that the guide no longer names, after a change to the Food catalog: shown, not chosen.
    readonly columnNoLongerNamed?: string;
}

const columnShown = (
    columns: readonly string[],
    column: string | undefined,
): Pick<WetFoodShown, 'column' | 'columnNoLongerNamed'> => {
    if (column === undefined) {
        return {};
    }
    return columns.includes(column) ? { column } : { columnNoLongerNamed: column };
};

// A food that left the Food catalog goes by its identifier and offers no column.
export const wetFoodsShown = ({ wetFoods }: Cat, catalog: FoodCatalog): readonly WetFoodShown[] =>
    wetFoods.map(({ column, ...wetFood }) => {
        const columns = namedColumnsOf(catalog, wetFood.foodId);
        return {
            ...wetFood,
            name: foodNameIn(catalog, wetFood.foodId),
            ...(columns !== undefined && { columns, ...columnShown(columns, column) }),
        };
    });
