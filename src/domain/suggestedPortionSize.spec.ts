import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import type { GuideRow } from './food';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aGuideRow } from './mocks/aGuideRow';
import { aWetFood } from './mocks/aWetFood';
import { expectRefusalNaming } from './mocks/expectRefusalNaming';
import { suggestedPortionSizeForFoods, suggestedPortionSizeOf } from './suggestedPortionSize';

const CATALOG = parseFoodCatalog(shippedCatalog);

const COLUMNS = ['first', 'second'];

describe('suggestedPortionSizeForFoods', () => {
    it('averages the foods read at the Measured weight against their Programs, rounded to a whole percent', () => {
        const cat = {
            referenceWeightLb: 11,
            measuredWeightLb: 12,
            foods: [
                { id: 'appetite-control-care', column: 'low' },
                { id: 'satiety-support', column: 'Post Weight-loss Maintenance' },
            ],
        };

        expect(suggestedPortionSizeForFoods(cat, CATALOG)).toEqual({ status: 'suggested', percent: 107 });
    });

    it('suggests 100% when the Measured weight is the Reference weight', () => {
        const cat = {
            referenceWeightLb: 13,
            measuredWeightLb: 13,
            foods: [
                { id: 'digestive-care', column: 'normal' },
                { id: 'satiety-support', column: 'Weight Loss' },
            ],
        };

        expect(suggestedPortionSizeForFoods(cat, CATALOG)).toEqual({ status: 'suggested', percent: 100 });
    });

    it('reads the amount on a straight line between the two rows around it, in the column the Cat uses', () => {
        const rows = [aGuideRow(10, { first: 100, second: 200 }), aGuideRow(14, { first: 110, second: 291 })];
        const catalog = [aFood({ guide: { columns: COLUMNS, rows } })];
        const cat = { referenceWeightLb: 10, measuredWeightLb: 12, foods: [{ id: 'a-food', column: 'second' }] };

        // Halfway between 200 g and 291 g is 245.5 g: 122.75% of 200 g.
        expect(suggestedPortionSizeForFoods(cat, catalog)).toEqual({ status: 'suggested', percent: 123 });
    });

    it('reads the straight line from the lower row when the Measured weight is off the midpoint', () => {
        const rows = [aGuideRow(10, { first: 200 }), aGuideRow(14, { first: 296 })];
        const cat = { referenceWeightLb: 10, measuredWeightLb: 11, foods: [{ id: 'a-food', column: 'first' }] };

        // A quarter of the way from 200 g to 296 g is 224 g: 112% of 200 g.
        expect(suggestedPortionSizeForFoods(cat, [aFood({ guide: { columns: COLUMNS, rows } })])).toEqual({
            status: 'suggested',
            percent: 112,
        });
    });

    it('picks the rows around the Measured weight by weight, whatever their order in the guide', () => {
        const rows = [aGuideRow(10, { first: 200 }), aGuideRow(14, { first: 291 }), aGuideRow(8, { first: 50 })];
        const cat = { referenceWeightLb: 10, measuredWeightLb: 12, foods: [{ id: 'a-food', column: 'first' }] };

        // Halfway between 200 g at 10 lb and 291 g at 14 lb is 245.5 g: 122.75% of 200 g.
        expect(suggestedPortionSizeForFoods(cat, [aFood({ guide: { columns: COLUMNS, rows } })])).toEqual({
            status: 'suggested',
            percent: 123,
        });
    });

    it('reports a weight below the lowest or above the highest row of any of its foods as beyond the guide', () => {
        // Appetite Control Care stops at 8.8 lb and 13 lb; Satiety Support goes from 4.4 lb to 19 lb.
        const aCatWeighing = (measuredWeightLb: number) => ({
            referenceWeightLb: 11,
            measuredWeightLb,
            foods: [
                { id: 'appetite-control-care', column: 'low' },
                { id: 'satiety-support', column: 'Post Weight-loss Maintenance' },
            ],
        });

        expect(suggestedPortionSizeForFoods(aCatWeighing(8.7), CATALOG)).toEqual({ status: 'beyond-guide' });
        expect(suggestedPortionSizeForFoods(aCatWeighing(13.1), CATALOG)).toEqual({ status: 'beyond-guide' });
        expect(suggestedPortionSizeForFoods(aCatWeighing(8.8), CATALOG)).toEqual({ status: 'suggested', percent: 85 });
        expect(suggestedPortionSizeForFoods(aCatWeighing(13), CATALOG)).toEqual({ status: 'suggested', percent: 114 });
    });

    it('reports beyond the guide when the food outside its rows is listed second', () => {
        const cat = {
            referenceWeightLb: 11,
            measuredWeightLb: 13.1,
            foods: [
                { id: 'satiety-support', column: 'Post Weight-loss Maintenance' },
                { id: 'appetite-control-care', column: 'low' },
            ],
        };

        expect(suggestedPortionSizeForFoods(cat, CATALOG)).toEqual({ status: 'beyond-guide' });
    });

    it('reports beyond the guide, not a missing figure, when the nearest rows to a weight outside it lack it', () => {
        const rows = [aGuideRow(8, { second: 80 }), aGuideRow(9, { second: 90 }), aGuideRow(10, { first: 100 })];
        const rowsUp = [aGuideRow(10, { first: 100 }), aGuideRow(12, { second: 120 }), aGuideRow(14, { second: 140 })];
        const suggestionFor = (guideRows: readonly GuideRow[], measuredWeightLb: number) =>
            suggestedPortionSizeForFoods(
                { referenceWeightLb: 10, measuredWeightLb, foods: [{ id: 'a-food', column: 'first' }] },
                [aFood({ guide: { columns: COLUMNS, rows: guideRows } })],
            );

        expect(suggestionFor(rows, 7)).toEqual({ status: 'beyond-guide' });
        expect(suggestionFor(rowsUp, 15)).toEqual({ status: 'beyond-guide' });
    });

    it('suggests nothing for a Cat with no Measured weight', () => {
        const unweighed = { referenceWeightLb: 11, foods: [{ id: 'digestive-care', column: 'low' }] };

        expect(suggestedPortionSizeForFoods(unweighed, CATALOG)).toEqual({ status: 'none' });
    });

    it('gives no food yet as the reason for no suggestion to a Cat with a Measured weight', () => {
        const unfed = { referenceWeightLb: 11, measuredWeightLb: 12, foods: [] };

        expect(suggestedPortionSizeForFoods(unfed, CATALOG)).toEqual({ status: 'unavailable', reason: 'no-food' });
    });

    it('fails, naming the food, when a food has no row at the Reference weight', () => {
        const rows = [aGuideRow(10, { first: 100 }), aGuideRow(12, { first: 120 })];
        const cat = { referenceWeightLb: 11, measuredWeightLb: 11, foods: [{ id: 'a-food', column: 'first' }] };

        expectRefusalNaming(/A food/, () =>
            suggestedPortionSizeForFoods(cat, [aFood({ name: 'A food', guide: { columns: COLUMNS, rows } })]),
        );
    });

    it('fails, naming the food, when a row around the Measured weight lacks the column the Cat uses', () => {
        const suggestionFor = (rows: readonly GuideRow[], referenceWeightLb: number) => () =>
            suggestedPortionSizeForFoods(
                { referenceWeightLb, measuredWeightLb: 11, foods: [{ id: 'a-food', column: 'first' }] },
                [aFood({ guide: { columns: COLUMNS, rows } })],
            );

        expectRefusalNaming(
            /A food/,
            suggestionFor([aGuideRow(10, { first: 100 }), aGuideRow(12, { second: 120 })], 10),
        );
        expectRefusalNaming(
            /A food/,
            suggestionFor([aGuideRow(10, { second: 100 }), aGuideRow(12, { first: 120 })], 12),
        );
    });

    it('fails on a food with no Program even when a food listed before it is beyond the guide', () => {
        const cat = {
            referenceWeightLb: 11,
            measuredWeightLb: 14,
            foods: [
                { id: 'appetite-control-care', column: 'low' },
                { id: 'a-missing-food', column: 'low' },
            ],
        };

        expectRefusalNaming(/a-missing-food/, () => suggestedPortionSizeForFoods(cat, CATALOG));
    });
});

describe('suggestedPortionSizeOf', () => {
    const catWeighing12Lb = (fields: Partial<Cat> = {}): Cat =>
        aCat({
            referenceWeightLb: 11,
            measuredWeightLb: 12,
            activityLevel: 'low',
            pellets: [{ foodId: 'appetite-control-care', share: 100 }],
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'Post Weight-loss Maintenance' })],
            ...fields,
        });

    it("reads Pellets in the Cat's Activity level and a Wet food in the column chosen for it", () => {
        expect(suggestedPortionSizeOf(catWeighing12Lb(), CATALOG)).toEqual({ status: 'suggested', percent: 107 });
    });

    it("reads a Wet food organised by activity in the Cat's Activity level", () => {
        const cat = catWeighing12Lb({
            activityLevel: 'normal',
            pellets: [],
            wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', column: 'Weight Loss' })],
        });

        // Halfway between 265 g and 305 g, of 265 g.
        expect(suggestedPortionSizeOf(cat, CATALOG)).toEqual({ status: 'suggested', percent: 108 });
    });

    it('gives a food with no Program as the reason for no suggestion', () => {
        const cat = catWeighing12Lb({ pellets: [{ foodId: 'a-missing-food', share: 100 }] });

        expect(suggestedPortionSizeOf(cat, CATALOG)).toEqual({ status: 'unavailable', reason: 'no-program' });
    });

    it('gives a food with no Program as the reason for Pellets whose guide is not organised by Activity level', () => {
        const catalog = [aFood({ id: 'a-food', guide: { columns: COLUMNS, rows: [aGuideRow(12, { first: 50 })] } })];
        const cat = catWeighing12Lb({ pellets: [{ foodId: 'a-food', share: 100 }], wetFoods: [] });

        expect(suggestedPortionSizeOf(cat, catalog)).toEqual({ status: 'unavailable', reason: 'no-program' });
    });

    it('gives a food with no row at the Reference weight as the reason for no suggestion', () => {
        const rows = [aGuideRow(10, { first: 100 }), aGuideRow(12, { first: 120 })];
        const catalog = [aFood({ id: 'a-food', guide: { columns: COLUMNS, rows } })];
        const cat = catWeighing12Lb({
            referenceWeightLb: 11,
            pellets: [],
            wetFoods: [aWetFood({ foodId: 'a-food', column: 'first' })],
        });

        expect(suggestedPortionSizeOf(cat, catalog)).toEqual({ status: 'unavailable', reason: 'no-program' });
    });

    it('gives a guide row with no figure for the column as its own reason, not a missing Program', () => {
        const rows = [aGuideRow(10, { first: 100 }), aGuideRow(12, { second: 120 })];
        const catalog = [aFood({ id: 'a-food', guide: { columns: COLUMNS, rows } })];
        const cat = catWeighing12Lb({
            referenceWeightLb: 10,
            measuredWeightLb: 11,
            pellets: [],
            wetFoods: [aWetFood({ foodId: 'a-food', column: 'first' })],
        });

        expect(suggestedPortionSizeOf(cat, catalog)).toEqual({ status: 'unavailable', reason: 'no-figure' });
    });

    it('lets an error that is not a refusal of the rules through', () => {
        const food = aFood({ id: 'a-food' });
        Object.defineProperty(food, 'guide', {
            get: () => {
                throw new RangeError('broken catalog');
            },
        });
        const cat = catWeighing12Lb({ pellets: [{ foodId: 'a-food', share: 100 }], wetFoods: [] });

        expect(() => suggestedPortionSizeOf(cat, [food])).toThrow(RangeError);
    });

    it('gives a Wet food whose guide column is not chosen yet as the reason for no suggestion', () => {
        const cat = catWeighing12Lb({ wetFoods: [aWetFood({ foodId: 'satiety-support' })] });

        expect(suggestedPortionSizeOf(cat, CATALOG)).toEqual({ status: 'unavailable', reason: 'no-column' });
    });

    it('gives no reason to a Cat with no Measured weight, whatever its foods', () => {
        const unchosen = aCat({ wetFoods: [aWetFood({ foodId: 'satiety-support' })] });
        const missing = aCat({ pellets: [{ foodId: 'a-missing-food', share: 100 }] });

        expect(suggestedPortionSizeOf(unchosen, CATALOG)).toEqual({ status: 'none' });
        expect(suggestedPortionSizeOf(missing, CATALOG)).toEqual({ status: 'none' });
    });
});
