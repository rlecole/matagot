import { QUARTERS_PER_CAN } from './canAmount';
import type { ServedRation } from './ration';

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
