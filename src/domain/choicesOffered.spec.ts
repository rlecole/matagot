import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { activityLevelsOffered, referenceWeightsOffered } from './choicesOffered';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';

const ELEVEN_AND_THIRTEEN = aFood({
    id: 'eleven-and-thirteen',
    guide: {
        columns: 'activity',
        rows: [
            { lb: 11, grams: { low: 50 } },
            { lb: 13, grams: { low: 60 } },
        ],
    },
});
const SEVEN_TO_THIRTEEN = aFood({
    id: 'seven-to-thirteen',
    kind: 'wet',
    guide: {
        columns: ['Weight Loss'],
        rows: [
            { lb: 13, grams: { 'Weight Loss': 260 } },
            { lb: 7, grams: { 'Weight Loss': 140 } },
            { lb: 11, grams: { 'Weight Loss': 220 } },
        ],
    },
});
const CATALOG = [ELEVEN_AND_THIRTEEN, SEVEN_TO_THIRTEEN];

const catEatingBoth = (activityLevel: Cat['activityLevel']): Cat =>
    aCat({
        activityLevel,
        pellets: [{ foodId: 'eleven-and-thirteen', share: 100 }],
        wetFoods: [
            { foodId: 'seven-to-thirteen', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 0 },
        ],
    });

describe('referenceWeightsOffered', () => {
    it('offers every weight the catalog publishes, once each and in order, to a Cat with no food', () => {
        expect(referenceWeightsOffered(aCat(), CATALOG)).toEqual([7, 11, 13]);
    });

    it('offers only the weights at which every one of its foods has a Program, in its column', () => {
        expect(referenceWeightsOffered(catEatingBoth('low'), CATALOG)).toEqual([11, 13]);
        expect(referenceWeightsOffered(catEatingBoth('normal'), CATALOG)).toEqual([]);
    });
});

describe('activityLevelsOffered', () => {
    it('offers every Activity level to a Cat with no food organised by activity', () => {
        const cat = aCat({
            wetFoods: [
                { foodId: 'seven-to-thirteen', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 0 },
            ],
        });
        expect(activityLevelsOffered(cat, CATALOG)).toEqual(['low', 'normal', 'high']);
    });

    it('offers only the Activity levels every food organised by activity publishes at its Reference weight', () => {
        const normalAtEleven = aFood({
            id: 'normal-at-eleven',
            kind: 'wet',
            guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 200, normal: 250, high: 300 } }] },
        });
        const cat = aCat({
            referenceWeightLb: 11,
            pellets: [{ foodId: 'low-and-normal', share: 100 }],
            wetFoods: [{ foodId: 'normal-at-eleven', morningQuarterCans: 0, eveningQuarterCans: 0 }],
        });
        const lowAndNormal = aFood({
            id: 'low-and-normal',
            guide: {
                columns: 'activity',
                rows: [
                    { lb: 11, grams: { low: 50, normal: 62 } },
                    { lb: 13, grams: { high: 80 } },
                ],
            },
        });
        expect(activityLevelsOffered(cat, [lowAndNormal, normalAtEleven])).toEqual(['low', 'normal']);
    });
});
