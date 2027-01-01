import type { Cat } from '@/domain/cat/cat';
import { isAtBothMeals } from './servingTime';

// With no food at both Meals, the Serving times set the split and the Morning share has nothing to split. A Cat with
// no food still counts as split by its Morning share.
export const isSplitByMorningShare = ({ pellets, wetFoods }: Cat): boolean =>
    (pellets.length === 0 && wetFoods.length === 0) || [...pellets, ...wetFoods].some(isAtBothMeals);

export const MORNING_SHARE_STEP = 5;
