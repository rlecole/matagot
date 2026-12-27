import { describe, expect, it } from 'vitest';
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

describe('referenceWeightsOffered', () => {
    it('offers every weight the catalog publishes, once each and in order, to a Cat with no food', () => {
        expect(referenceWeightsOffered(aCat(), CATALOG)).toEqual([7, 11, 13]);
    });
});
