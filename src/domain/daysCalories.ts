import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { NoProgram } from './noProgram';
import type { ServedRation } from './ration';
import { readRation } from './readRation';

const GRAMS_PER_KG = 1000;

// Counted on the grams served, so the figure is the day as it is on the tiles.
export const daysCalories = ({ pellets, wetFoods }: ServedRation): number => {
    const pelletsKcal = pellets.map(({ food, dailyGrams }) => (dailyGrams * food.calorieFigure) / GRAMS_PER_KG);
    const wetFoodsKcal = wetFoods.map(({ food, morningQuarterCans, eveningQuarterCans }) => {
        const grams = ((morningQuarterCans + eveningQuarterCans) * food.canGrams) / QUARTERS_PER_CAN;
        return (grams * food.calorieFigure) / GRAMS_PER_KG;
    });
    return Math.round([...pelletsKcal, ...wetFoodsKcal].reduce((sum, kcal) => sum + kcal, 0));
};

// None for a Cat served nothing: one with no food, or with a food that has no Program.
export const daysCaloriesOf = (cat: Cat, catalog: FoodCatalog): number | undefined => {
    const ration = readRation(cat, catalog);
    return ration instanceof NoProgram || ration.kind === 'no-food' ? undefined : daysCalories(ration);
};
