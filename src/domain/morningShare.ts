import type { Cat } from './cat';
import { isAtBothMeals } from './servingTime';
import { WHOLE_PERCENT } from './wholePercent';

const partLabel = (part: number): string => {
    if (part === 0) {
        return 'none';
    }
    return part === WHOLE_PERCENT ? 'all' : `${part}%`;
};

// The labels at both ends of the Morning share slider: what each Meal gets of the Day's calories.
export interface MorningShareEnds {
    readonly morning: string;
    readonly evening: string;
}

export const morningShareEnds = ({ morningShare }: Cat): MorningShareEnds => ({
    morning: partLabel(morningShare),
    evening: partLabel(WHOLE_PERCENT - morningShare),
});

// With no food at both Meals, the Serving times set the split and the Morning share has nothing to split. A Cat with
// no food still counts as split by its Morning share.
export const isSplitByMorningShare = ({ pellets, wetFoods }: Cat): boolean =>
    (pellets.length === 0 && wetFoods.length === 0) || [...pellets, ...wetFoods].some(isAtBothMeals);

export const MORNING_SHARE_STEP = 5;
