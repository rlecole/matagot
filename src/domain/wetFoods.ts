import type { Cat } from './cat';
import { foodsOfferedToAdd } from './choicesOffered';
import { foodNameIn, type FoodCatalog } from './foodCatalog';
import { SERVING_TIMES } from './servingTime';

type WetFood = Cat['wetFoods'][number];

// A Wet food comes at no Can, served in the evening; one whose guide is not by activity comes with the first of its
// columns.
// A food not offered to the Cat (eaten already, not a Wet food) adds nothing.
export const addOfferedWetFood = (cat: Cat, catalog: FoodCatalog, foodId: string): Cat | undefined => {
    const food = foodsOfferedToAdd(cat, catalog, 'wet').find(({ id }) => id === foodId);
    if (food === undefined) {
        return undefined;
    }
    const columns = food.guide?.columns;
    const column = columns === 'activity' ? undefined : columns?.[0];
    const added: WetFood = { foodId, ...(column && { column }), dailyQuarterCans: 0, servingTime: 'evening' };
    return { ...cat, wetFoods: [...cat.wetFoods, added] };
};

export const removeWetFood = (cat: Cat, foodId: string): Cat => ({
    ...cat,
    wetFoods: cat.wetFoods.filter((wetFood) => wetFood.foodId !== foodId),
});

// None for a guide organised by Activity level, a food with no Feeding guide, or one that left the Food catalog.
const namedColumnsOf = (catalog: FoodCatalog, foodId: string): readonly string[] | undefined => {
    const columns = catalog.find(({ id }) => id === foodId)?.guide?.columns;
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

// Any other value than a Serving time changes nothing.
export const chooseServingTime = (cat: Cat, foodId: string, value: string): Cat | undefined => {
    const servingTime = SERVING_TIMES.find((known) => known === value);
    if (servingTime === undefined) {
        return undefined;
    }
    return {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) => (wetFood.foodId === foodId ? { ...wetFood, servingTime } : wetFood)),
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
