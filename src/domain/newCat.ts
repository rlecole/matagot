import type { Cat } from './cat';
import { referenceWeightsOffered } from './choicesOffered';
import type { FoodCatalog } from './foodCatalog';

interface NewCatFields {
    readonly id: string;
    readonly name: string;
    readonly measuredWeightLb?: number;
}

// Offered weights come lightest first, so at equal distance the heavier one wins, as a half rounds up.
const nearest = (lightest: number, heavier: readonly number[], measuredWeightLb: number): number =>
    heavier.reduce(
        (best, lb) => (Math.abs(lb - measuredWeightLb) <= Math.abs(best - measuredWeightLb) ? lb : best),
        lightest,
    );

export const newCat = ({ id, name, measuredWeightLb }: NewCatFields, catalog: FoodCatalog): Cat => {
    const unfed: Cat = {
        id,
        name,
        referenceWeightLb: 0,
        ...(measuredWeightLb === undefined ? {} : { measuredWeightLb }),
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
