import type { Cat } from './cat';
import { referenceWeightsOffered } from './choicesOffered';
import type { FoodCatalog } from './foodCatalog';

interface NewCatFields {
    readonly id: string;
    readonly name: string;
}

export const newCat = ({ id, name }: NewCatFields, catalog: FoodCatalog): Cat => {
    const unfed: Cat = {
        id,
        name,
        referenceWeightLb: 0,
        activityLevel: 'low',
        portionSize: 100,
        morningShare: 50,
        pellets: [],
        wetFoods: [],
    };
    const [lowest = 0] = referenceWeightsOffered(unfed, catalog);
    return { ...unfed, referenceWeightLb: lowest };
};
