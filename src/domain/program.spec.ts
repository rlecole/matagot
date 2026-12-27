import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { aFood } from './mocks/aFood';
import { programOf } from './program';

const FOOD = aFood({
    name: 'Satiety Support',
    guide: { columns: ['Weight Loss'], rows: [{ lb: 11, grams: { 'Weight Loss': 250 } }] },
});

const failureOf = (referenceWeightLb: number, column: string | undefined): unknown => {
    try {
        programOf(FOOD, referenceWeightLb, column);
    } catch (error: unknown) {
        return error;
    }
    return undefined;
};

describe('programOf', () => {
    it("gives the guide's grams at the Reference weight, in the column read for the Cat", () => {
        expect(programOf(FOOD, 11, 'Weight Loss')).toBe(250);
    });

    it('refuses, naming the food, a Reference weight the guide has no row for, with no nearest row', () => {
        const failure = failureOf(12, 'Weight Loss');

        expect(failure).toBeInstanceOf(DomainError);
        expect(failure).toHaveProperty('kind', 'invalid');
        expect(String(failure)).toMatch(/Satiety Support/);
    });

    it('refuses, naming the food, a column the guide does not give, or no column at all', () => {
        for (const failure of [failureOf(11, 'Weight Maintenance'), failureOf(11, undefined)]) {
            expect(failure).toBeInstanceOf(DomainError);
            expect(failure).toHaveProperty('kind', 'invalid');
            expect(String(failure)).toMatch(/Satiety Support/);
        }
    });
});
