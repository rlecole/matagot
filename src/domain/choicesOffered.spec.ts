import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { referenceWeightsOffered } from './choicesOffered';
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
