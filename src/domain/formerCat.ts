import { QUARTERS_PER_CAN } from './canAmount';
import type { Cat } from './cat';
import { columnHeld } from './catWithActivityLevel';
import type { CatWithMealCans } from './catWithMealCans';
import type { ActivityLevel, Food } from './food';
import { foodOrNoneOf, type FoodCatalog } from './foodCatalog';
import { AT_BOTH_MEALS } from './servingTime';
import { sum } from './sum';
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

// The grams per day the food's guide gives at the Cat's Reference weight, in the column of its Activity level or the
// one chosen for the food: the figure its Portion size was a percent of. No interpolation and no nearest row.
const figureAt = (cat: FormerCat, food: Food, chosenColumn?: string): number | undefined => {
    const column = columnHeld(cat.activityLevel, food, chosenColumn);
    const row = food.guide?.rows.find(({ lb }) => lb === cat.referenceWeightLb);
    return Object.entries(row?.grams ?? {}).find(([name]) => name === column)?.[1];
};

interface PelletsFigure {
    readonly foodId: string;
    readonly share: number;
    readonly figure: number;
}

// Each Wet food's part of the figures of the day, its Cans over its own figure, and each pellet food's figure. None
// when one of them cannot be read.
const figuresOf = (cat: FormerCat, catalog: FoodCatalog) => {
    const wetParts = cat.wetFoods.map(({ foodId, column, morningQuarterCans, eveningQuarterCans }) => {
        const food = foodOrNoneOf(catalog, foodId, 'wet');
        const figure = food && figureAt(cat, food, column);
        if (food === undefined || figure === undefined) {
            return undefined;
        }
        return ((morningQuarterCans + eveningQuarterCans) * food.canGrams) / QUARTERS_PER_CAN / figure;
    });
    const pellets = cat.pellets.map(({ foodId, share }): PelletsFigure | undefined => {
        const food = foodOrNoneOf(catalog, foodId, 'pellets');
        const figure = food && figureAt(cat, food);
        return figure === undefined ? undefined : { foodId, share, figure };
    });
    const readWetParts = wetParts.filter((part) => part !== undefined);
    const readPellets = pellets.filter((food) => food !== undefined);
    return readWetParts.length === wetParts.length && readPellets.length === pellets.length
        ? { wetPart: sum(readWetParts), pellets: readPellets }
        : undefined;
};

// The daily grams of each pellet food that the former Ration gave, so the bowls stay as they were. None for a Cat
// whose Ration could not be worked out: a food gone from the Food catalog or of the other kind, or with no figure at
// its Reference weight.
export const formerDailyGrams = (cat: FormerCat, catalog: FoodCatalog): Cat['pellets'] | undefined => {
    const figures = figuresOf(cat, catalog);
    if (figures === undefined) {
        return undefined;
    }
    const leftForPellets = Math.max(cat.portionSize / WHOLE_PERCENT - figures.wetPart, 0);
    return figures.pellets.map(({ foodId, share, figure }) => ({
        foodId,
        dailyGrams: Math.round((figure * leftForPellets * share) / WHOLE_PERCENT),
        servingTime: AT_BOTH_MEALS,
    }));
};
