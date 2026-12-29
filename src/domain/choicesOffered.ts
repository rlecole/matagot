import type { Cat } from './cat';
import { ACTIVITY_LEVELS, type Food } from './food';
import { foodOf, type FoodCatalog } from './foodCatalog';

// A food that left the Food catalog, or is listed under the other kind, is refused, naming it.
const foodsEaten = (cat: Cat, catalog: FoodCatalog): readonly Food[] => [
    ...cat.pellets.map(({ foodId }) => foodOf(catalog, foodId, 'pellets')),
    ...cat.wetFoods.map(({ foodId }) => foodOf(catalog, foodId, 'wet')),
];

// A level a guide publishes on every one of its rows, so the guide can be read at any Measured weight.
export const activityLevelsOffered = (cat: Cat, catalog: FoodCatalog): readonly Cat['activityLevel'][] => {
    const byActivity = foodsEaten(cat, catalog).filter(({ guide }) => guide?.columns === 'activity');
    return ACTIVITY_LEVELS.filter((level) =>
        byActivity.every(({ guide }) => guide?.rows.every(({ grams }) => Object.hasOwn(grams, level))),
    );
};

// A column the guide gives on every one of its rows, so the guide can be read at any Measured weight, in the order of
// the Food catalog.
export const columnsOffered = ({ guide }: Food): readonly string[] => {
    if (guide === undefined) {
        return [];
    }
    const columns = guide.columns === 'activity' ? ACTIVITY_LEVELS : guide.columns;
    return columns.filter((column) => guide.rows.every(({ grams }) => Object.hasOwn(grams, column)));
};

// A food added to a Cat starts on the first column offered; one with none, as with no Feeding guide, holds no column.
export const startingColumn = (food: Food): { readonly column?: string } => {
    const [first] = columnsOffered(food);
    return first === undefined ? {} : { column: first };
};

export const foodsOfferedToAdd = (cat: Cat, catalog: FoodCatalog, kind: Food['kind']): readonly Food[] => {
    const eatenIds = new Set(foodsEaten(cat, catalog).map(({ id }) => id));
    return catalog.filter((food) => food.kind === kind && !eatenIds.has(food.id));
};
