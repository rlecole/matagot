import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';
import type { FoodCatalog } from './foodCatalog';
import { programOf } from './program';

interface RationPellets {
    readonly food: Food;
    readonly dailyGrams: number;
    readonly morningGrams: number;
    readonly eveningGrams: number;
}

interface RationWetFood {
    readonly food: Food;
    readonly morningQuarterCans: number;
    readonly eveningQuarterCans: number;
}

interface NearestCanCount {
    readonly quarterCans: number;
    readonly dayPercentage: number;
}

type Ration =
    | { readonly kind: 'no-food' }
    | {
          readonly kind: 'served';
          readonly pellets: readonly RationPellets[];
          readonly wetFoods: readonly RationWetFood[];
          // A whole percent, like the Portion size it is set against.
          readonly dayPercentage: number;
          readonly isOverTarget: boolean;
          readonly nearestCanCount?: NearestCanCount;
      };

const QUARTERS_PER_CAN = 4;

const KIND_NAMES = { pellets: 'Pellets', wet: 'a Wet food' } as const;

const isOfKind = <Kind extends Food['kind']>(food: Food, kind: Kind): food is Extract<Food, { kind: Kind }> =>
    food.kind === kind;

const foodOf = <Kind extends Food['kind']>(
    catalog: FoodCatalog,
    foodId: string,
    kind: Kind,
): Extract<Food, { kind: Kind }> => {
    const food = catalog.find(({ id }) => id === foodId);
    if (food === undefined || !isOfKind(food, kind)) {
        throw new DomainError('invalid', `${food?.name ?? foodId} is not ${KIND_NAMES[kind]} in the Food catalog.`);
    }
    return food;
};

// The Cat's Activity level picks the column, unless the guide is not organised by activity.
const columnOf = (cat: Cat, food: Food, chosenColumn?: string): string | undefined =>
    food.guide.columns === 'activity' ? cat.activityLevel : chosenColumn;

interface WetFoodPart extends RationWetFood {
    // The share of its Program that one quarter-Can of this food makes.
    readonly quarterPart: number;
}

const nearestCanCountOf = (portionSize: number, wetFoods: readonly WetFoodPart[]): NearestCanCount | undefined => {
    const [onlyWetFood, ...otherWetFoods] = wetFoods;
    if (onlyWetFood === undefined || otherWetFoods.length > 0) {
        return undefined;
    }
    const quarterCans = Math.round(portionSize / 100 / onlyWetFood.quarterPart);
    return { quarterCans, dayPercentage: Math.round(quarterCans * onlyWetFood.quarterPart * 100) };
};

export const ration = (cat: Cat, catalog: FoodCatalog): Ration => {
    if (cat.pellets.length === 0 && cat.wetFoods.length === 0) {
        return { kind: 'no-food' };
    }
    const wetFoods = cat.wetFoods.map(({ foodId, column, morningQuarterCans, eveningQuarterCans }): WetFoodPart => {
        const food = foodOf(catalog, foodId, 'wet');
        const quarterPart =
            food.canGrams / QUARTERS_PER_CAN / programOf(food, cat.referenceWeightLb, columnOf(cat, food, column));
        return { food, morningQuarterCans, eveningQuarterCans, quarterPart };
    });
    const wetPart = wetFoods.reduce(
        (sum, { morningQuarterCans, eveningQuarterCans, quarterPart }) =>
            sum + (morningQuarterCans + eveningQuarterCans) * quarterPart,
        0,
    );
    const leftForPellets = Math.max(cat.portionSize / 100 - wetPart, 0);
    const pellets = cat.pellets.map(({ foodId, share }) => {
        const food = foodOf(catalog, foodId, 'pellets');
        const dailyGrams = Math.round(
            (programOf(food, cat.referenceWeightLb, columnOf(cat, food)) * leftForPellets * share) / 100,
        );
        const morningGrams = Math.round((dailyGrams * cat.morningShare) / 100);
        return { food, dailyGrams, morningGrams, eveningGrams: dailyGrams - morningGrams };
    });
    const hasPellets = pellets.length > 0;
    const nearestCanCount = nearestCanCountOf(cat.portionSize, wetFoods);
    return {
        kind: 'served',
        pellets,
        wetFoods: wetFoods.map(({ food, morningQuarterCans, eveningQuarterCans }) => ({
            food,
            morningQuarterCans,
            eveningQuarterCans,
        })),
        dayPercentage: Math.round((wetPart + (hasPellets ? leftForPellets : 0)) * 100),
        isOverTarget: wetPart * 100 > cat.portionSize,
        ...(!hasPellets && nearestCanCount !== undefined && { nearestCanCount }),
    };
};
