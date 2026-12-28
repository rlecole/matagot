import type { Cat } from './cat';
import { daysCaloriesOf } from './daysCalories';
import type { FoodCatalog } from './foodCatalog';
import { formerDailyGrams } from './formerCat';
import {
    FILE_FORMAT,
    FORMAT_BEFORE_TARGETS,
    FORMAT_WITH_REFERENCE_WEIGHTS,
    type ReadSettingsFile,
    type SavedSettings,
    type SettingsFile,
    type StoredSettings,
} from './settingsFile';

// Each Cat's Reference weight is dropped. Each pellet food gets the daily grams its former Ration gave, so the bowls
// stay as they were. A Cat of the format before Calorie targets opens at 100% of its Calorie target; one served
// nothing opens with none.
const inCurrentFormat = (settingsFile: ReadSettingsFile, catalog: FoodCatalog): SettingsFile => {
    if (settingsFile.formatVersion === FILE_FORMAT) {
        return settingsFile;
    }
    if (settingsFile.formatVersion === FORMAT_WITH_REFERENCE_WEIGHTS) {
        return { formatVersion: FILE_FORMAT, cats: settingsFile.cats };
    }
    const cats = settingsFile.cats.map((former) => {
        const { referenceWeightLb: dropped, portionSize: replaced, pellets: shared, ...kept } = former;
        const cat: Cat = { ...kept, pellets: formerDailyGrams(former, catalog) };
        if (settingsFile.formatVersion !== FORMAT_BEFORE_TARGETS) {
            return cat;
        }
        const calorieTarget = daysCaloriesOf(cat, catalog);
        return calorieTarget === undefined ? cat : { ...cat, calorieTarget };
    });
    return { formatVersion: FILE_FORMAT, cats };
};

// With no Settings file yet, the Owner starts from an empty one, created at the first save.
export const savedSettingsOf = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings =>
    stored.kind === 'found'
        ? { settingsFile: inCurrentFormat(stored.settingsFile, catalog), revision: stored.revision }
        : { settingsFile: { formatVersion: FILE_FORMAT, cats: [] }, revision: undefined };
