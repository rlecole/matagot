import { isCalorieTarget } from './calorieTarget';
import { withDailyCans } from './catWithMealCans';
import { daysCaloriesServed } from './daysCalories';
import type { FoodCatalog } from './foodCatalog';
import { formerDailyGrams } from './formerCat';
import { type CatWithActivityLevel, withGuideColumns } from './guideColumns';
import {
    FILE_FORMAT,
    FORMAT_BEFORE_TARGETS,
    FORMAT_WITH_ACTIVITY_LEVELS,
    isWithMealCans,
    type ReadSettingsFile,
    type SavedSettings,
    type SettingsFile,
    type StoredSettings,
} from './settingsFile';

// Each Cat's Reference weight is dropped. Each pellet food gets the daily grams its former Ration gave, and each Wet
// food its Cans by the day with a Serving time, the Morning share becoming the whole-day share its Meals gave, so the
// bowls stay nearly as they were. A Cat whose former Ration cannot be worked out gets 0 g of each pellet food. A Cat
// of the format before Calorie targets opens at 100% of its Calorie target; one served nothing, served no calories or
// whose Ration cannot be worked out opens with none, as a Calorie target is above 0 and the Day's calories of such a
// Cat would count its Cans alone.
const withActivityLevels = (
    settingsFile: Exclude<ReadSettingsFile, SettingsFile>,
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
        const pellets = dailyGrams ?? former.pellets.map(({ foodId }) => ({ foodId, dailyGrams: 0 }));
        const cat = withDailyCans({ ...kept, pellets }, catalog);
        if (settingsFile.formatVersion !== FORMAT_BEFORE_TARGETS || dailyGrams === undefined) {
            return cat;
        }
        const calorieTarget = daysCaloriesServed(cat, catalog);
        return calorieTarget === undefined || !isCalorieTarget(calorieTarget) ? cat : { ...cat, calorieTarget };
    });
};

// Each food of a Cat of an older format then gets its own Guide column, from the Cat's Activity level.
const inCurrentFormat = (settingsFile: ReadSettingsFile, catalog: FoodCatalog): SettingsFile =>
    settingsFile.formatVersion === FILE_FORMAT
        ? settingsFile
        : {
              formatVersion: FILE_FORMAT,
              cats: withActivityLevels(settingsFile, catalog).map((cat) => withGuideColumns(cat, catalog)),
          };

// With no Settings file yet, the Owner starts from an empty one, created at the first save.
export const savedSettingsOf = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings =>
    stored.kind === 'found'
        ? { settingsFile: inCurrentFormat(stored.settingsFile, catalog), revision: stored.revision }
        : { settingsFile: { formatVersion: FILE_FORMAT, cats: [] }, revision: undefined };
