import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';
import type { FoodCatalog } from './foodCatalog';

interface PelletsServing {
    readonly food: Food;
    readonly dailyGrams: number;
    readonly morningGrams: number;
    readonly eveningGrams: number;
}

interface WetFoodServing {
    readonly food: Food;
    readonly morningQuarterCans: number;
    readonly eveningQuarterCans: number;
}

interface Nearest {
    readonly quarterCans: number;
    readonly dayPercent: number;
}

type Ration =
    | { readonly kind: 'no-food' }
    | {
          readonly kind: 'served';
          readonly pellets: readonly PelletsServing[];
          readonly wetFoods: readonly WetFoodServing[];
          // The day's whole percentage of the Cat's Programs, against its Portion size.
          readonly dayPercent: number;
          readonly isOverTarget: boolean;
          // A hint for a Cat with no Pellets and exactly one Wet food.
          readonly nearest?: Nearest;
      };

const QUARTERS_PER_CAN = 4;

const KIND_NAMES = { pellets: 'Pellets food', wet: 'Wet food' } as const;

const foodOf = <Kind extends Food['kind']>(
    catalog: FoodCatalog,
    foodId: string,
    kind: Kind,
): Extract<Food, { kind: Kind }> => {
    const food = catalog.find(
        (candidate): candidate is Extract<Food, { kind: Kind }> => candidate.id === foodId && candidate.kind === kind,
    );
    if (food === undefined) {
        throw new DomainError('invalid', `${foodId} is not a ${KIND_NAMES[kind]} of the Food catalog.`);
    }
    return food;
};

// The guide's grams per day at the Cat's Reference weight, in the column of its Activity level, or in the
// column chosen for this food when the guide is not organised by activity.
// No interpolation and no nearest row: a missing figure refuses the pairing.
const programOf = (cat: Cat, food: Food, chosenColumn?: string): number => {
    const column = food.guide.columns === 'activity' ? cat.activityLevel : chosenColumn;
    const row = food.guide.rows.find(({ lb }) => lb === cat.referenceWeightLb);
    if (row === undefined) {
        throw new DomainError('invalid', `${food.name} has no Program at ${cat.referenceWeightLb} lb.`);
    }
    const figure = Object.entries(row.grams).find(([name]) => name === column);
    if (figure === undefined) {
        throw new DomainError('invalid', `${food.name} has no Program in the Cat's column.`);
    }
    return figure[1];
};

interface WetFoodPart extends WetFoodServing {
    // The share of its Program that one quarter-Can of this food makes.
    readonly quarterPart: number;
}

// The quarter-Can count whose share of the Program is nearest the Portion size, for a single Wet food.
const nearestOf = (portionSize: number, wetFoods: readonly WetFoodPart[]): Nearest | undefined => {
    const [onlyWetFood, ...otherWetFoods] = wetFoods;
    if (onlyWetFood === undefined || otherWetFoods.length > 0) {
        return undefined;
    }
    const quarterCans = Math.round(portionSize / 100 / onlyWetFood.quarterPart);
    return { quarterCans, dayPercent: Math.round(quarterCans * onlyWetFood.quarterPart * 100) };
};

export const ration = (cat: Cat, catalog: FoodCatalog): Ration => {
    if (cat.pellets.length === 0 && cat.wetFoods.length === 0) {
        return { kind: 'no-food' };
    }
    const wetFoods = cat.wetFoods.map(({ foodId, column, morningQuarterCans, eveningQuarterCans }): WetFoodPart => {
        const food = foodOf(catalog, foodId, 'wet');
        const quarterPart = food.canGrams / QUARTERS_PER_CAN / programOf(cat, food, column);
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
        const dailyGrams = Math.round((programOf(cat, food) * leftForPellets * share) / 100);
        const morningGrams = Math.round((dailyGrams * cat.morningShare) / 100);
        return { food, dailyGrams, morningGrams, eveningGrams: dailyGrams - morningGrams };
    });
    const hasPellets = pellets.length > 0;
    const nearest = nearestOf(cat.portionSize, wetFoods);
    return {
        kind: 'served',
        pellets,
        wetFoods: wetFoods.map(({ food, morningQuarterCans, eveningQuarterCans }) => ({
            food,
            morningQuarterCans,
            eveningQuarterCans,
        })),
        dayPercent: Math.round((wetPart + (hasPellets ? leftForPellets : 0)) * 100),
        isOverTarget: wetPart * 100 > cat.portionSize,
        ...(!hasPellets && nearest !== undefined && { nearest }),
    };
};
