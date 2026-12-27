import type { Cat } from './cat';
import { referenceWeightsOffered } from './choicesOffered';
import type { FoodCatalog } from './foodCatalog';
import { type SettingsFile, unusedCatId } from './settingsFile';

interface NewCatFields {
    readonly id: string;
    readonly name: string;
    readonly measuredWeightLb?: number;
}

// Offered weights come lightest first, so at equal distance the heavier one wins, as a half rounds up.
const nearest = (lightest: number, heavier: readonly number[], measuredWeightLb: number): number =>
    heavier.reduce(
        (best, lb) => (Math.abs(best - measuredWeightLb) < Math.abs(lb - measuredWeightLb) ? best : lb),
        lightest,
    );

export const newCat = ({ id, name, measuredWeightLb }: NewCatFields, catalog: FoodCatalog): Cat => {
    const unfed: Cat = {
        id,
        name,
        referenceWeightLb: 0,
        measuredWeightLb,
        activityLevel: 'low',
        portionSize: 100,
        morningShare: 50,
        pellets: [],
        wetFoods: [],
    };
    const [lightest = 0, ...heavier] = referenceWeightsOffered(unfed, catalog);
    const referenceWeightLb = measuredWeightLb === undefined ? lightest : nearest(lightest, heavier, measuredWeightLb);
    return { ...unfed, referenceWeightLb };
};

const NEW_CAT_NAME = 'New cat';

// The Cat that + Add a cat appends: named New cat until the Owner renames it.
export const catToAdd = (settingsFile: SettingsFile, catalog: FoodCatalog): Cat =>
    newCat({ id: unusedCatId(settingsFile), name: NEW_CAT_NAME }, catalog);
