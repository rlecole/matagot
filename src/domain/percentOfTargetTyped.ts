import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { dailyGramsIn, withPercentOfTarget } from './pellets';

// Read as the daily grams field reads, so it is refused the same way: a cleared field is 0%.
export const percentOfTargetIn = (text: string): number | 'refused' => dailyGramsIn(text);

// Undefined, and the Cat stays as it is, when what is typed is refused or the percent changes nothing.
export const changePercentOfTarget = (
    cat: Cat,
    catalog: FoodCatalog,
    foodId: string,
    text: string,
): Cat | undefined => {
    const percent = percentOfTargetIn(text);
    return percent === 'refused' ? undefined : withPercentOfTarget(cat, catalog, foodId, percent);
};
