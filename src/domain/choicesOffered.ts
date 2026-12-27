import type { Cat } from './cat';
import { ACTIVITY_LEVELS, type Food } from './food';
import { foodIn, type FoodCatalog } from './foodCatalog';
import { columnOf } from './program';

interface FoodEaten {
    readonly food: Food;
    readonly column: string | undefined;
}

const hasProgramAt = ({ food, column }: FoodEaten, lb: number): boolean =>
    food.guide.rows.some((row) => row.lb === lb && column !== undefined && Object.hasOwn(row.grams, column));

const foodsEaten = (cat: Cat, catalog: FoodCatalog): readonly FoodEaten[] =>
    [...cat.pellets, ...cat.wetFoods].map((eaten) => {
        const food = foodIn(catalog, eaten.foodId);
        return { food, column: columnOf(cat, food, 'column' in eaten ? eaten.column : undefined) };
    });

export const referenceWeightsOffered = (cat: Cat, catalog: FoodCatalog): readonly number[] => {
    const weights = new Set(catalog.flatMap(({ guide }) => guide.rows.map(({ lb }) => lb)));
    const eaten = foodsEaten(cat, catalog);
    return [...weights]
        .filter((lb) => eaten.every((food) => hasProgramAt(food, lb)))
        .toSorted((one, other) => one - other);
};

export const activityLevelsOffered = (cat: Cat, catalog: FoodCatalog): readonly Cat['activityLevel'][] => {
    const byActivity = foodsEaten(cat, catalog).filter(({ food }) => food.guide.columns === 'activity');
    return ACTIVITY_LEVELS.filter((level) =>
        byActivity.every(({ food }) => hasProgramAt({ food, column: level }, cat.referenceWeightLb)),
    );
};
