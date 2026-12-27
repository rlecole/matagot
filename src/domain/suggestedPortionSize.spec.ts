import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import type { Food, GuideRow } from './food';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { suggestedPortionSize } from './suggestedPortionSize';

const CATALOG = parseFoodCatalog(shippedCatalog);

const aRow = (lb: number, grams: Record<string, number>): GuideRow => ({ lb, grams });

const aFood = ({ id = 'a-food', rows }: { id?: string; rows: readonly GuideRow[] }): Food => ({
    id,
    name: 'A food',
    kind: 'pellets',
    guide: { columns: ['first', 'second'], rows },
});

describe('suggestedPortionSize', () => {
    it('averages the foods read at the Measured weight against their Programs, rounded to a whole percent', () => {
        const cat = {
            referenceLb: 11,
            measuredLb: 12,
            foods: [
                { id: 'appetite-control-care', column: 'low' },
                { id: 'satiety-support', column: 'Post Weight-loss Maintenance' },
            ],
        };

        expect(suggestedPortionSize(cat, CATALOG)).toEqual({ status: 'suggested', percent: 107 });
    });

    it('suggests 100% when the Measured weight is the Reference weight', () => {
        const cat = {
            referenceLb: 13,
            measuredLb: 13,
            foods: [
                { id: 'digestive-care', column: 'normal' },
                { id: 'satiety-support', column: 'Weight Loss' },
            ],
        };

        expect(suggestedPortionSize(cat, CATALOG)).toEqual({ status: 'suggested', percent: 100 });
    });

    it('reads the amount on a straight line between the two rows around it, in the column the Cat uses', () => {
        const rows = [aRow(10, { first: 100, second: 200 }), aRow(14, { first: 110, second: 291 })];
        const catalog = [aFood({ rows })];
        const cat = { referenceLb: 10, measuredLb: 12, foods: [{ id: 'a-food', column: 'second' }] };

        // Halfway between 200 g and 291 g is 245.5 g: 122.75% of 200 g.
        expect(suggestedPortionSize(cat, catalog)).toEqual({ status: 'suggested', percent: 123 });
    });

    it('reads the straight line from the lower row when the Measured weight is off the midpoint', () => {
        const rows = [aRow(10, { first: 200 }), aRow(14, { first: 296 })];
        const cat = { referenceLb: 10, measuredLb: 11, foods: [{ id: 'a-food', column: 'first' }] };

        // A quarter of the way from 200 g to 296 g is 224 g: 112% of 200 g.
        expect(suggestedPortionSize(cat, [aFood({ rows })])).toEqual({ status: 'suggested', percent: 112 });
    });

    it('picks the rows around the Measured weight by weight, whatever their order in the guide', () => {
        const rows = [aRow(10, { first: 200 }), aRow(14, { first: 291 }), aRow(8, { first: 50 })];
        const cat = { referenceLb: 10, measuredLb: 12, foods: [{ id: 'a-food', column: 'first' }] };

        // Halfway between 200 g at 10 lb and 291 g at 14 lb is 245.5 g: 122.75% of 200 g.
        expect(suggestedPortionSize(cat, [aFood({ rows })])).toEqual({ status: 'suggested', percent: 123 });
    });

    it('reports a weight below the lowest or above the highest row of any of its foods as beyond the guide', () => {
        // Appetite Control Care stops at 8.8 lb and 13 lb; Satiety Support goes from 4.4 lb to 19 lb.
        const aCatWeighing = (measuredLb: number) => ({
            referenceLb: 11,
            measuredLb,
            foods: [
                { id: 'appetite-control-care', column: 'low' },
                { id: 'satiety-support', column: 'Post Weight-loss Maintenance' },
            ],
        });

        expect(suggestedPortionSize(aCatWeighing(8.7), CATALOG)).toEqual({ status: 'beyond-guide' });
        expect(suggestedPortionSize(aCatWeighing(13.1), CATALOG)).toEqual({ status: 'beyond-guide' });
        expect(suggestedPortionSize(aCatWeighing(8.8), CATALOG)).toEqual({ status: 'suggested', percent: 85 });
        expect(suggestedPortionSize(aCatWeighing(13), CATALOG)).toEqual({ status: 'suggested', percent: 114 });
    });

    it('reports beyond the guide when the food outside its rows is listed second', () => {
        const cat = {
            referenceLb: 11,
            measuredLb: 13.1,
            foods: [
                { id: 'satiety-support', column: 'Post Weight-loss Maintenance' },
                { id: 'appetite-control-care', column: 'low' },
            ],
        };

        expect(suggestedPortionSize(cat, CATALOG)).toEqual({ status: 'beyond-guide' });
    });

    it('suggests nothing for a Cat with no Measured weight or no food', () => {
        const unweighed = { referenceLb: 11, foods: [{ id: 'digestive-care', column: 'low' }] };
        const unfed = { referenceLb: 11, measuredLb: 12, foods: [] };

        expect(suggestedPortionSize(unweighed, CATALOG)).toEqual({ status: 'none' });
        expect(suggestedPortionSize(unfed, CATALOG)).toEqual({ status: 'none' });
    });

    it('fails, naming the food, when a food has no Program for the Cat', () => {
        const catalog = [aFood({ rows: [aRow(10, { first: 100 }), aRow(12, { first: 110 })] })];
        const failureFor = (id: string, column: string, referenceLb: number): unknown => {
            try {
                suggestedPortionSize({ referenceLb, measuredLb: 11, foods: [{ id, column }] }, catalog);
            } catch (error: unknown) {
                return error;
            }
            return undefined;
        };
        const noRow = failureFor('a-food', 'first', 11);
        const noColumn = failureFor('a-food', 'second', 10);
        const notInCatalog = failureFor('another-food', 'first', 10);

        for (const failure of [noRow, noColumn, notInCatalog]) {
            expect(failure).toBeInstanceOf(DomainError);
            expect(failure).toHaveProperty('kind', 'invalid');
        }
        expect(String(noRow)).toMatch(/a-food/);
        expect(String(noColumn)).toMatch(/a-food/);
        expect(String(notInCatalog)).toMatch(/another-food/);
    });

    it('fails, naming the food, when a row around the Measured weight lacks the column the Cat uses', () => {
        const failureFor = (rows: readonly GuideRow[], referenceLb: number): unknown => {
            const cat = { referenceLb, measuredLb: 11, foods: [{ id: 'a-food', column: 'first' }] };
            try {
                suggestedPortionSize(cat, [aFood({ rows })]);
            } catch (error: unknown) {
                return error;
            }
            return undefined;
        };
        const upperLacks = failureFor([aRow(10, { first: 100 }), aRow(12, { second: 120 })], 10);
        const lowerLacks = failureFor([aRow(10, { second: 100 }), aRow(12, { first: 120 })], 12);

        for (const failure of [upperLacks, lowerLacks]) {
            expect(failure).toBeInstanceOf(DomainError);
            expect(failure).toHaveProperty('kind', 'invalid');
            expect(String(failure)).toMatch(/a-food/);
        }
    });

    it('fails on a food with no Program even when a food listed before it is beyond the guide', () => {
        const cat = {
            referenceLb: 11,
            measuredLb: 14,
            foods: [
                { id: 'appetite-control-care', column: 'low' },
                { id: 'a-missing-food', column: 'low' },
            ],
        };

        expect(() => suggestedPortionSize(cat, CATALOG)).toThrow(DomainError);
        expect(() => suggestedPortionSize(cat, CATALOG)).toThrow(/a-missing-food/);
    });
});
