import { describe, expect, it } from 'vitest';
import { aFood } from './mocks/aFood';
import { expectRefusalNaming } from './mocks/expectRefusalNaming';
import { programOf } from './program';

const FOOD = aFood({
    name: 'Satiety Support',
    guide: { columns: ['Weight Loss'], rows: [{ lb: 11, grams: { 'Weight Loss': 250 } }] },
});

describe('programOf', () => {
    it("gives the guide's grams at the Reference weight, in the column read for the Cat", () => {
        expect(programOf(FOOD, 11, 'Weight Loss')).toBe(250);
    });

    it('refuses, naming the food, a Reference weight the guide has no row for, with no nearest row', () => {
        expectRefusalNaming(/Satiety Support/, () => programOf(FOOD, 12, 'Weight Loss'));
    });

    it('refuses, naming the food, a column the guide does not give, or no column at all', () => {
        expectRefusalNaming(/Satiety Support/, () => programOf(FOOD, 11, 'Weight Maintenance'));
        expectRefusalNaming(/Satiety Support/, () => programOf(FOOD, 11, undefined));
    });
});
