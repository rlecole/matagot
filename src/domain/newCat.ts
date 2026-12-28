import { calorieSuggestionsOf } from './calorieSuggestions';
import { type CanStep, stepCans } from './cans';
import type { Cat } from './cat';
import type { FoodCatalog } from './foodCatalog';
import { changeCat, type SettingsFile, unusedCatId } from './settingsFile';

interface NewCatFields {
    readonly id: string;
    readonly name: string;
}

export const newCat = ({ id, name }: NewCatFields): Cat => ({
    id,
    name,
    activityLevel: 'low',
    morningShare: 50,
    pellets: [],
    wetFoods: [],
});

const NEW_CAT_NAME = 'New cat';

// No Cat of the saved Settings file lends its identifier either: a Cat is new while that file does not hold it.
export const catToAdd = (tryOut: SettingsFile, saved: SettingsFile): Cat =>
    newCat({ id: unusedCatId(tryOut, saved), name: NEW_CAT_NAME });

const suggestedKcalOf = (cat: Cat, catalog: FoodCatalog): number | undefined => {
    const { target } = calorieSuggestionsOf(cat, catalog);
    return target.status === 'suggested' ? target.kcal : undefined;
};

// A Calorie target typed by hand stays while the suggestion does; with no suggestion, the Cat has no target.
const followingSuggestion = (shown: Cat, changed: Cat, catalog: FoodCatalog): Cat => {
    const suggested = suggestedKcalOf(changed, catalog);
    if (suggested === suggestedKcalOf(shown, catalog)) {
        return changed;
    }
    const { calorieTarget: replaced, ...untargeted } = changed;
    return suggested === undefined ? untargeted : { ...untargeted, calorieTarget: suggested };
};

// Until its first Save, a Cat is new: its Calorie target follows the Suggested calorie target, which its Measured
// weight, Activity level, foods and amounts move. Once saved, it follows no suggestion: only "Use" copies one in.
export const changeCatInTryOut = (
    tryOut: SettingsFile,
    saved: SettingsFile,
    changed: Cat,
    catalog: FoodCatalog,
): SettingsFile => {
    const isSaved = saved.cats.some(({ id }) => id === changed.id);
    return changeCat(tryOut, changed.id, (shown) => (isSaved ? changed : followingSuggestion(shown, changed, catalog)));
};

// A Can step moves the Suggested calorie target, so it goes through the rule of a changed Cat.
export const stepCansInTryOut = (
    tryOut: SettingsFile,
    saved: SettingsFile,
    catId: string,
    step: CanStep,
    catalog: FoodCatalog,
): SettingsFile =>
    tryOut.cats
        .filter(({ id }) => id === catId)
        .reduce((file, cat) => changeCatInTryOut(file, saved, stepCans(cat, step, catalog), catalog), tryOut);
