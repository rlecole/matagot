import { isCalorieTarget } from './calorieTarget';
import { withDailyCans } from './catWithMealCans';
import { daysCaloriesServed } from './daysCalories';
import type { FoodCatalog } from './foodCatalog';
import { formerDailyGrams } from './formerCat';
import { type CatWithActivityLevel, withGuideColumns } from './catWithActivityLevel';
import { holdsColumnsOffered } from './guideColumns';
import { AT_BOTH_MEALS } from './servingTime';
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
const readableIn = (stored: Extract<StoredSettings, { kind: 'found' }>, catalog: FoodCatalog): SettingsFile => {
    const settingsFile = inCurrentFormat(stored.settingsFile, catalog);
    if (!settingsFile.cats.every((cat) => holdsColumnsOffered(cat, catalog))) {
        throw new UnreadableSettingsFile(stored.revision);
    }
    return settingsFile;
};

// With no Settings file yet, the Owner starts from an empty one, created at the first save.
export const savedSettingsOf = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings =>
    stored.kind === 'found'
        ? { settingsFile: readableIn(stored, catalog), revision: stored.revision }
        : { settingsFile: { formatVersion: FILE_FORMAT, cats: [] }, revision: undefined };
