import { aCat } from './aCat';
import { aCatWithActivityLevel } from './aCatWithActivityLevel';
import { aCatWithMealCans } from './aCatWithMealCans';
import { aFormerCat } from './aFormerCat';
import { aWetFood } from './aWetFood';

export const CAT_A = aCat({
    id: 'cat-a',
    name: 'Cat A',
    measuredWeightLb: 10.4,
    morningShare: 40,
    calorieTarget: 205,
    pellets: [
        { foodId: 'digestive-care', column: 'normal', dailyGrams: 21, servingTime: 'morning' },
        { foodId: 'appetite-control-care', column: 'low', dailyGrams: 9, servingTime: 'evening' },
    ],
    wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', column: 'low', dailyQuarterCans: 3, servingTime: 'both' })],
});
export const CAT_B = aCat({
    id: 'cat-b',
    name: 'Cat B',
    wetFoods: [aWetFood({ foodId: 'weight-loss-loaf', column: 'loss', dailyQuarterCans: 4, servingTime: 'evening' })],
});

export const RAW_MEAL_CANS = { foodId: 'digestive-care-loaf', morningQuarterCans: 2, eveningQuarterCans: 1 };

// Cat A as the format before guide columns for each food holds it: one Activity level, and no column on its Pellets.
export const CAT_A_WITH_ACTIVITY_LEVEL = aCatWithActivityLevel({
    ...CAT_A,
    activityLevel: 'normal',
    pellets: [{ foodId: 'digestive-care', dailyGrams: 21 }],
});

// Cat A as the formats before Serving times hold it, its Cans given at each Meal.
export const CAT_A_WITH_MEAL_CANS = aCatWithMealCans({ ...CAT_A_WITH_ACTIVITY_LEVEL, wetFoods: [RAW_MEAL_CANS] });

// A Cat of the format before daily grams, its Pellets set by a Portion size and Shares.
export const FORMER_CAT_A = aFormerCat({
    ...CAT_A_WITH_MEAL_CANS,
    referenceWeightLb: 11,
    portionSize: 90,
    pellets: [
        { foodId: 'digestive-care', share: 70 },
        { foodId: 'appetite-control-care', share: 30 },
    ],
});
