import type { Food } from './food';
import type { Ration } from './ration';

export type Meal = 'morning' | 'evening';

export interface ServedAtMeal {
    readonly pellets: readonly { readonly food: Food; readonly grams: number }[];
    readonly wetFoods: readonly { readonly food: Food; readonly quarterCans: number }[];
}

// Pellets are always listed, at 0 g too, so the Owner sees they are left out; a Wet food appears only at a Meal
// where it is served.
export const servedAt = (ration: Ration, meal: Meal): ServedAtMeal => {
    if (ration.kind === 'no-food') {
        return { pellets: [], wetFoods: [] };
    }
    return {
        pellets: ration.pellets.map(({ food, morningGrams, eveningGrams }) => ({
            food,
            grams: meal === 'morning' ? morningGrams : eveningGrams,
        })),
        wetFoods: ration.wetFoods
            .map(({ food, dailyQuarterCans, morningQuarterCans }) => ({
                food,
                quarterCans: meal === 'morning' ? morningQuarterCans : dailyQuarterCans - morningQuarterCans,
            }))
            .filter(({ quarterCans }) => quarterCans > 0),
    };
};
