import { describe, expect, it } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { MAINTENANCE } from '@/domain/mocks/workedCats';
import { columnChoicesOf } from './columnChoices';

const CATALOG = theShippedCatalog();

describe('columnChoicesOf', () => {
    it('labels each Activity level of a guide by activity as an activity', () => {
        // The shipped guides by activity give no high column.
        const byActivity = aFood({
            id: 'by-activity',
            guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 50, normal: 62, high: 80 } }] },
        });

        expect(columnChoicesOf([byActivity], 'by-activity')).toEqual([
            { column: 'low', label: 'low activity' },
            { column: 'normal', label: 'normal activity' },
            { column: 'high', label: 'high activity' },
        ]);
    });

    it('offers the columns a guide names by their own names', () => {
        expect(columnChoicesOf(CATALOG, 'satiety-support')).toEqual([
            { column: 'Weight Loss', label: 'Weight Loss' },
            { column: MAINTENANCE, label: MAINTENANCE },
        ]);
    });

    it('offers no choice for a food with no Feeding guide', () => {
        expect(columnChoicesOf([aFood({ id: 'no-guide', guide: undefined })], 'no-guide')).toEqual([]);
    });

    it('offers no choice for a food gone from the Food catalog', () => {
        expect(columnChoicesOf(CATALOG, 'gone')).toEqual([]);
    });
});
