import { isCalorieTarget } from '@/domain/calories/calorieTarget';
import { daysCaloriesServed } from '@/domain/calories/daysCalories';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { foodOffItsColumns } from '@/domain/food/guideColumns';
import { AT_BOTH_MEALS } from '@/domain/ration/servingTime';
import { formerDailyGrams } from './formerCat';
import { type CatWithActivityLevel, withGuideColumns } from './catWithActivityLevel';
import { withDailyCans } from './catWithMealCans';
import {
    FILE_FORMAT,
    FORMAT_BEFORE_PELLETS_SERVING_TIMES,
    FORMAT_BEFORE_TARGETS,
    FORMAT_WITH_ACTIVITY_LEVELS,
    isWithMealCans,
    type ReadSettingsFile,
    type SavedSettings,
    type SettingsFile,
    type StoredSettings,
    UnreadableSettingsFile,
} from './settingsFile';
import { invalid } from './settingsFileFields';

// Each Cat's Reference weight is dropped. Each pellet food gets the daily grams its former Ration gave, and each Wet
// food its Cans by the day with a Serving time, the Morning share becoming the whole-day share its Meals gave, so the
// bowls stay nearly as they were. A Cat whose former Ration cannot be worked out gets 0 g of each pellet food. A Cat
// of the format before Calorie targets opens at 100% of its Calorie target; one served nothing, served no calories or
// whose Ration cannot be worked out opens with none, as a Calorie target is above 0 and the Day's calories of such a
// Cat would count its Cans alone.
const convertedToCatsWithActivityLevel = (
    settingsFile: Exclude<
        ReadSettingsFile,
        { readonly formatVersion: typeof FILE_FORMAT | typeof FORMAT_BEFORE_PELLETS_SERVING_TIMES }
    >,
    catalog: FoodCatalog,
): readonly CatWithActivityLevel[] => {
    if (settingsFile.formatVersion === FORMAT_WITH_ACTIVITY_LEVELS) {
        return settingsFile.cats;
    }
    if (isWithMealCans(settingsFile)) {
        return settingsFile.cats.map((cat) => withDailyCans(cat, catalog));
    }
    return settingsFile.cats.map((former) => {
        const { referenceWeightLb: dropped, portionSize: replaced, pellets: shared, ...kept } = former;
        const dailyGrams = formerDailyGrams(former, catalog);
        const pellets =
            dailyGrams ?? former.pellets.map(({ foodId }) => ({ foodId, dailyGrams: 0, servingTime: AT_BOTH_MEALS }));
        const cat = withDailyCans({ ...kept, pellets }, catalog);
        if (settingsFile.formatVersion !== FORMAT_BEFORE_TARGETS || dailyGrams === undefined) {
            return cat;
        }
        const calorieTarget = daysCaloriesServed(cat, catalog);
        return calorieTarget === undefined || !isCalorieTarget(calorieTarget) ? cat : { ...cat, calorieTarget };
    });
};

// Each food of a Cat of an older format then gets its own Guide column, from the Cat's Activity level. A Cat of the
// format before Serving times of Pellets is read with each pellet food at both Meals, and kept as it is.
const inCurrentFormat = (settingsFile: ReadSettingsFile, catalog: FoodCatalog): SettingsFile => {
    if (settingsFile.formatVersion === FILE_FORMAT) {
        return settingsFile;
    }
    if (settingsFile.formatVersion === FORMAT_BEFORE_PELLETS_SERVING_TIMES) {
        return { formatVersion: FILE_FORMAT, cats: settingsFile.cats };
    }
    return {
        formatVersion: FILE_FORMAT,
        cats: convertedToCatsWithActivityLevel(settingsFile, catalog).map((cat) => withGuideColumns(cat, catalog)),
    };
};

// A food's column is checked against its guide, which the Settings file does not hold: a file of the current format
// whose column a guide does not give cannot be read, as a file holding any other invalid value. The check sits here,
// not in the store, as only the Food catalog holds the guides. The store's guard against writing over an unreadable
// file need not see it: such a file is never opened, so its revision is never the one a Save is made over.
export const savedSettingsOf = (
    stored: StoredSettings,
    catalog: FoodCatalog,
): SavedSettings | UnreadableSettingsFile => {
    // With no Settings file yet, the Owner starts from an empty one, created at the first save.
    if (stored.kind === 'none') {
        return { settingsFile: { formatVersion: FILE_FORMAT, cats: [] }, revision: undefined };
    }
    const settingsFile = inCurrentFormat(stored.settingsFile, catalog);
    for (const cat of settingsFile.cats) {
        const food = foodOffItsColumns(cat, catalog);
        if (food !== undefined) {
            return new UnreadableSettingsFile(
                stored.revision,
                invalid(`the guide column of ${food.foodId} for ${cat.id} is not one its Feeding guide gives.`),
            );
        }
    }
    return { settingsFile, revision: stored.revision };
};
