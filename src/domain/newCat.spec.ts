import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aSettingsFile } from './mocks/aSettingsFile';
import { catToAdd, newCat } from './newCat';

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
    it('starts with no food, a Morning share of 50%, a Portion size of 100% and a low Activity level', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG)).toMatchObject({
            id: 'cat-c',
            name: 'Cat C',
            pellets: [],
            wetFoods: [],
            morningShare: 50,
            portionSize: 100,
            activityLevel: 'low',
        });
    });

    it('starts at the lightest Reference weight offered when no Measured weight is recorded', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C' }, CATALOG).referenceWeightLb).toBe(7);
    });

    it('preselects the offered Reference weight nearest its Measured weight, the heavier one at equal distance', () => {
        const referenceWeightFor = (measuredWeightLb: number): number =>
            newCat({ id: 'cat-c', name: 'Cat C', measuredWeightLb }, CATALOG).referenceWeightLb;
        expect(referenceWeightFor(10.2)).toBe(11);
        expect(referenceWeightFor(8.9)).toBe(7);
        expect(referenceWeightFor(12)).toBe(13);
        expect(referenceWeightFor(25)).toBe(13);
    });

    it('records its Measured weight', () => {
        expect(newCat({ id: 'cat-c', name: 'Cat C', measuredWeightLb: 10.2 }, CATALOG).measuredWeightLb).toBe(10.2);
    });
});

describe('catToAdd', () => {
    it('is a Cat named New cat, under an identifier no Cat of the file has, with the defaults of newCat', () => {
        const settingsFile = aSettingsFile({ cats: [aCat({ id: 'cat-1' })] });

        expect(catToAdd(settingsFile, CATALOG)).toMatchObject({
            id: 'cat-2',
            name: 'New cat',
            referenceWeightLb: 7,
            pellets: [],
            wetFoods: [],
            morningShare: 50,
            portionSize: 100,
            activityLevel: 'low',
        });
    });
});
