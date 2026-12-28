import { calorieSuggestionsOf } from './calorieSuggestions';
import { type CanStep, stepCans } from './cans';
import type { Cat } from './cat';
import { referenceWeightsOffered } from './choicesOffered';
import { offeredOrNone } from './choicesShown';
import type { FoodCatalog } from './foodCatalog';
import { changeCat, type SettingsFile, unusedCatId } from './settingsFile';
import { suggestedPortionSizeOf } from './suggestedPortionSize';

interface NewCatFields {
    readonly id: string;
    readonly name: string;
}

// With no suggestion, a new Cat's Portion size is Royal Canin's recommendation.
const UNSUGGESTED_PORTION_SIZE = 100;

// With no Measured weight yet, a new Cat starts at the lightest Reference weight offered.
export const newCat = ({ id, name }: NewCatFields, catalog: FoodCatalog): Cat => {
    const unfed: Cat = {
        id,
        name,
        referenceWeightLb: 0,
        activityLevel: 'low',
        portionSize: UNSUGGESTED_PORTION_SIZE,
        morningShare: 50,
        pellets: [],
        wetFoods: [],
    };
    const [lightest = 0] = referenceWeightsOffered(unfed, catalog);
    return { ...unfed, referenceWeightLb: lightest };
};

const NEW_CAT_NAME = 'New cat';

// No Cat of the saved Settings file lends its identifier either: a Cat is new while that file does not hold it.
export const catToAdd = (tryOut: SettingsFile, saved: SettingsFile, catalog: FoodCatalog): Cat =>
    newCat({ id: unusedCatId(tryOut, saved), name: NEW_CAT_NAME }, catalog);

// Offered weights come lightest first, so at equal distance the heavier one wins, as a half rounds up.
const nearest = (lightest: number, heavier: readonly number[], measuredWeightLb: number): number =>
    heavier.reduce(
        (best, lb) => (Math.abs(best - measuredWeightLb) < Math.abs(lb - measuredWeightLb) ? best : lb),
        lightest,
    );

const sameFoods = (one: Cat, other: Cat): boolean =>
    one.pellets.length === other.pellets.length &&
    one.pellets.every(({ foodId }, index) => other.pellets[index]?.foodId === foodId) &&
    one.wetFoods.length === other.wetFoods.length &&
    one.wetFoods.every(
        ({ foodId, column }, index) =>
            other.wetFoods[index]?.foodId === foodId && other.wetFoods[index]?.column === column,
    );

// What a new Cat's first ration is read from: the Suggested portion size depends on all of it.
const sameBasis = (one: Cat, other: Cat): boolean =>
    one.measuredWeightLb === other.measuredWeightLb &&
    one.activityLevel === other.activityLevel &&
    sameFoods(one, other);

const placedAgain = (cat: Cat, catalog: FoodCatalog): Cat => {
    const [lightest, ...heavier] = offeredOrNone(() => referenceWeightsOffered(cat, catalog));
    const placed =
        cat.measuredWeightLb === undefined || lightest === undefined
            ? cat
            : { ...cat, referenceWeightLb: nearest(lightest, heavier, cat.measuredWeightLb) };
    const suggestion = suggestedPortionSizeOf(placed, catalog);
    return {
        ...placed,
        portionSize: suggestion.status === 'suggested' ? suggestion.percent : UNSUGGESTED_PORTION_SIZE,
    };
};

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

// Until its first Save, a Cat is new: when its Measured weight, Activity level or foods change, it moves to the
// Reference weight nearest its Measured weight and to the Suggested portion size, or to 100% with no suggestion, so
// its first ration is sensible. A Reference weight or Portion size the Owner sets stays until one of those changes
// again. Its Calorie target follows the Suggested calorie target the same way, which its Cans move too. Once saved,
// neither follows a suggestion: only "Use" copies one in.
export const changeCatInTryOut = (
    tryOut: SettingsFile,
    saved: SettingsFile,
    changed: Cat,
    catalog: FoodCatalog,
): SettingsFile => {
    const isSaved = saved.cats.some(({ id }) => id === changed.id);
    return changeCat(tryOut, changed.id, (shown) => {
        if (isSaved) {
            return changed;
        }
        const placed = sameBasis(shown, changed) ? changed : placedAgain(changed, catalog);
        return followingSuggestion(shown, placed, catalog);
    });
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
        .reduce((file, cat) => changeCatInTryOut(file, saved, stepCans(cat, step), catalog), tryOut);
