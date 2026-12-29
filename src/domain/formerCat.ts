import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import type { CatWithMealCans } from './catWithMealCans';
import { DomainError } from './domainError';
import type { ActivityLevel, Food } from './food';
import { foodOf, type FoodCatalog } from './foodCatalog';
import { WHOLE_PERCENT } from './wholePercent';

// A Cat as Settings files of formats 1 and 2 hold it: its Pellets came from a Portion size, a whole percent of the
// figure its guides gave for the whole day, and Shares, whole percents of the Pellets adding up to 100.
export interface FormerCat {
    readonly id: string;
    readonly name: string;
    readonly referenceWeightLb: number;
    readonly measuredWeightLb?: number;
    readonly activityLevel: ActivityLevel;
    readonly portionSize: number;
    readonly morningShare: number;
    readonly calorieTarget?: number;
    readonly pellets: readonly { readonly foodId: string; readonly share: number }[];
    readonly wetFoods: CatWithMealCans['wetFoods'];
}

// The Cat's Activity level, or the column chosen for a Wet food whose guide is not organised by activity.
const columnOf = ({ activityLevel }: FormerCat, food: Food, chosenColumn?: string): string | undefined =>
    food.guide?.columns === 'activity' ? activityLevel : chosenColumn;

// The grams per day the food's guide gives at the Cat's Reference weight, in the column of its Activity level or the
// one chosen for the food: the figure its Portion size was a percent of. No interpolation and no nearest row.
const figureAt = (cat: FormerCat, food: Food, chosenColumn?: string): number => {
    const column = columnOf(cat, food, chosenColumn);
    const row = food.guide?.rows.find(({ lb }) => lb === cat.referenceWeightLb);
    const figure = Object.entries(row?.grams ?? {}).find(([name]) => name === column)?.[1];
    if (figure === undefined) {
        throw new DomainError('invalid', `${food.name} has no figure at ${cat.referenceWeightLb} lb for ${cat.id}.`);
    }
    return figure;
};

const gramsFromFigures = (cat: FormerCat, catalog: FoodCatalog): Cat['pellets'] => {
    const wetPart = cat.wetFoods.reduce((sum, { foodId, column, morningQuarterCans, eveningQuarterCans }) => {
        const food = foodOf(catalog, foodId, 'wet');
        const figure = figureAt(cat, food, column);
        return sum + ((morningQuarterCans + eveningQuarterCans) * food.canGrams) / QUARTERS_PER_CAN / figure;
    }, 0);
    const leftForPellets = Math.max(cat.portionSize / WHOLE_PERCENT - wetPart, 0);
    return cat.pellets.map(({ foodId, share }) => {
        const food = foodOf(catalog, foodId, 'pellets');
        const figure = figureAt(cat, food);
        return { foodId, dailyGrams: Math.round((figure * leftForPellets * share) / WHOLE_PERCENT) };
    });
};

// The daily grams of each pellet food that the former Ration gave, so the bowls stay as they were. None for a Cat
// whose Ration could not be worked out: a food gone from the Food catalog or of the other kind, or with no figure at
// its Reference weight.
export const formerDailyGrams = (cat: FormerCat, catalog: FoodCatalog): Cat['pellets'] | undefined => {
    try {
        return gramsFromFigures(cat, catalog);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return undefined;
        }
        throw error;
    }
};
