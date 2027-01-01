import type { Food } from '@/domain/food/food';
import type { Ration } from './ration';
import { isServedAt, type Meal } from './servingTime';

export interface ServedAtMeal {
    readonly pellets: readonly { readonly food: Food; readonly grams: number }[];
    readonly wetFoods: readonly { readonly food: Food; readonly quarterCans: number }[];
}

// A pellet food is listed at each Meal of its Serving time, at 0 g too, so the Owner sees where the Ration put
// nothing; a Wet food appears only at a Meal where it is served.
export const servedAt = (ration: Ration, meal: Meal): ServedAtMeal => {
    if (ration.kind === 'no-food') {
        return { pellets: [], wetFoods: [] };
    }
    return {
        pellets: ration.pellets
            .filter(({ servingTime }) => isServedAt(servingTime, meal))
            .map(({ food, morningGrams, eveningGrams }) => ({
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
