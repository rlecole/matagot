import type { Cat } from './cat';
import { ACTIVITY_LEVELS, type Food } from './food';
import { foodOf, type FoodCatalog } from './foodCatalog';
import { columnOf, hasProgram } from './program';

interface FoodEaten {
    readonly food: Food;
    readonly column: string | undefined;
}

const foodsEaten = (cat: Cat, catalog: FoodCatalog): readonly FoodEaten[] =>
    [
        ...cat.pellets.map(({ foodId }) => ({ food: foodOf(catalog, foodId, 'pellets'), column: undefined })),
        ...cat.wetFoods.map(({ foodId, column }) => ({ food: foodOf(catalog, foodId, 'wet'), column })),
    ].map(({ food, column }) => ({ food, column: columnOf(cat, food, column) }));

export const referenceWeightsOffered = (cat: Cat, catalog: FoodCatalog): readonly number[] => {
    const weights = new Set(catalog.flatMap(({ guide }) => guide.rows.map(({ lb }) => lb)));
    const eaten = foodsEaten(cat, catalog);
    return [...weights]
        .filter((lb) => eaten.every(({ food, column }) => hasProgram(food, lb, column)))
        .toSorted((one, other) => one - other);
};

export const activityLevelsOffered = (cat: Cat, catalog: FoodCatalog): readonly Cat['activityLevel'][] => {
    const byActivity = foodsEaten(cat, catalog).filter(({ food }) => food.guide.columns === 'activity');
    return ACTIVITY_LEVELS.filter((level) =>
        byActivity.every(({ food }) => hasProgram(food, cat.referenceWeightLb, level)),
    );
};

// Pellets carry no chosen column, so Pellets whose guide is not by activity never have a Program.
const hasProgramFor = (cat: Cat, food: Food): boolean => {
    const { columns } = food.guide;
    const candidates = columns === 'activity' || food.kind === 'pellets' ? [columnOf(cat, food)] : columns;
    return candidates.some((column) => hasProgram(food, cat.referenceWeightLb, column));
};

export const foodsOfferedToAdd = (cat: Cat, catalog: FoodCatalog, kind: Food['kind']): readonly Food[] => {
    const eatenIds = new Set([...cat.pellets, ...cat.wetFoods].map(({ foodId }) => foodId));
    return catalog.filter((food) => food.kind === kind && !eatenIds.has(food.id) && hasProgramFor(cat, food));
};
