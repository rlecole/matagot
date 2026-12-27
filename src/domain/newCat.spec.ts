import { describe, expect, it } from 'vitest';
import { aFood } from './mocks/aFood';
import { newCat } from './newCat';

const CATALOG = [
    aFood({
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50 } },
                { lb: 7, grams: { low: 35 } },
                { lb: 13, grams: { low: 60 } },
            ],
        },
    }),
];

describe('newCat', () => {
    it('starts with no food, a Morning share of 50% and a Portion size of 100%', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG)).toMatchObject({
            id: 'cat-c',
            name: 'Cat C',
            pellets: [],
            wetFoods: [],
            morningShare: 50,
            portionSize: 100,
        });
    });

    it('starts at the lightest Reference weight offered when no Measured weight is recorded', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG).referenceWeightLb).toBe(7);
    });
});
