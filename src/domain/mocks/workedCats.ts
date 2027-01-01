import type { CatWithMealCans } from '@/domain/settingsFile/catWithMealCans';
import type { FormerCat } from '@/domain/settingsFile/formerCat';
import type { Cat } from '@/domain/cat/cat';
import { aCat } from './aCat';
import { aCatWithMealCans } from './aCatWithMealCans';
import { aFormerCat } from './aFormerCat';
import { aWetFood } from './aWetFood';
import type { WithPelletsFields } from './aPellets';

// The guide column Cat B's Satiety Support is read in.
export const MAINTENANCE = 'Post Weight-loss Maintenance';

// The fields of Cat A's Wet food, for aWetFood: half a Can of Digestive Care Loaf in Sauce, low activity column, in
// the evening.
export const CAT_A_WET_FOOD = {
    foodId: 'digestive-care-loaf',
    column: 'low',
    dailyQuarterCans: 2,
    servingTime: 'evening',
} as const satisfies Partial<Cat['wetFoods'][number]>;

// The fields of Cat B's Wet food, for aWetFood: one Can of Satiety Support, maintenance column, in the evening.
export const CAT_B_WET_FOOD = {
    foodId: 'satiety-support',
    column: MAINTENANCE,
    dailyQuarterCans: 4,
    servingTime: 'evening',
} as const satisfies Partial<Cat['wetFoods'][number]>;

// Cat A and Cat B of the spec's worked cases, at the whole-day Morning share their Settings converted to.
// Cat A: 30 g of Digestive Care, low activity column, and its Wet food.
export const workedCatA = (fields: WithPelletsFields<Cat> = {}): Cat =>
    aCat({
        id: 'cat-a',
        name: 'Cat A',
        morningShare: 45,
        pellets: [{ foodId: 'digestive-care', column: 'low', dailyGrams: 30 }],
        wetFoods: [aWetFood(CAT_A_WET_FOOD)],
        ...fields,
    });

// Cat B: 52 g of Appetite Control Care, low activity column, and its Wet food.
export const workedCatB = (fields: WithPelletsFields<Cat> = {}): Cat =>
    aCat({
        id: 'cat-b',
        name: 'Cat B',
        morningShare: 45,
        pellets: [{ foodId: 'appetite-control-care', column: 'low', dailyGrams: 52 }],
        wetFoods: [aWetFood(CAT_B_WET_FOOD)],
        ...fields,
    });

// As a file of the format before Serving times holds them: Cans at each Meal, a Morning share of 60% of the Pellets.
export const workedMealCansCatA = (fields: WithPelletsFields<CatWithMealCans> = {}): CatWithMealCans =>
    aCatWithMealCans({
        id: 'cat-a',
        name: 'Cat A',
        morningShare: 60,
        pellets: [{ foodId: 'digestive-care', dailyGrams: 30 }],
        wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
        ...fields,
    });

export const workedMealCansCatB = (fields: WithPelletsFields<CatWithMealCans> = {}): CatWithMealCans =>
    aCatWithMealCans({
        id: 'cat-b',
        name: 'Cat B',
        morningShare: 60,
        pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
        wetFoods: [{ foodId: 'satiety-support', column: MAINTENANCE, morningQuarterCans: 0, eveningQuarterCans: 4 }],
        ...fields,
    });

// As a file of the format before daily grams holds them: a Portion size at a Reference weight, and Shares.
export const workedFormerCatA = (fields: Partial<FormerCat> = {}): FormerCat =>
    aFormerCat({
        id: 'cat-a',
        name: 'Cat A',
        referenceWeightLb: 11,
        portionSize: 80,
        morningShare: 60,
        pellets: [{ foodId: 'digestive-care', share: 100 }],
        wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
        ...fields,
    });

export const workedFormerCatB = (fields: Partial<FormerCat> = {}): FormerCat =>
    aFormerCat({
        id: 'cat-b',
        name: 'Cat B',
        referenceWeightLb: 13,
        portionSize: 108,
        morningShare: 60,
        pellets: [{ foodId: 'appetite-control-care', share: 100 }],
        wetFoods: [{ foodId: 'satiety-support', column: MAINTENANCE, morningQuarterCans: 0, eveningQuarterCans: 4 }],
        ...fields,
    });
