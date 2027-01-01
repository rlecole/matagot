import { describe, expect, it } from 'vitest';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aFood } from '@/domain/mocks/aFood';
import { aGuideRow } from '@/domain/mocks/aGuideRow';
import type { GuideRow } from './food';
import { foodOrNoneIn } from './foodCatalog';
import { guideGramsAt } from './guideGrams';

const CATALOG = theShippedCatalog();
const shippedFood = (id: string) => foodOrNoneIn(CATALOG, id) ?? expect.unreachable(`${id} is not shipped.`);
const APPETITE_CONTROL_CARE = shippedFood('appetite-control-care');
const SATIETY_SUPPORT = shippedFood('satiety-support');

const aGuide = (rows: readonly GuideRow[]) => aFood({ guide: { columns: ['first', 'second'], rows } });

describe('guideGramsAt', () => {
    it('reads the straight line between the two rows around the Measured weight, in the column given', () => {
        // Halfway between 57 g and 65 g.
        expect(guideGramsAt(APPETITE_CONTROL_CARE, 'low', 12)).toEqual({ grams: 61, isEstimate: false });
    });

    it('reads the row itself for a Measured weight on a row', () => {
        expect(guideGramsAt(SATIETY_SUPPORT, 'Post Weight-loss Maintenance', 12)).toEqual({
            grams: 285,
            isEstimate: false,
        });
    });

    it('reads the line from the lower row when the Measured weight is off the midpoint', () => {
        // A quarter of the way from 200 g to 296 g.
        expect(
            guideGramsAt(aGuide([aGuideRow(10, { first: 200 }), aGuideRow(14, { first: 296 })]), 'first', 11),
        ).toEqual({
            grams: 224,
            isEstimate: false,
        });
    });

    it('picks the rows around the Measured weight by weight, whatever their order in the guide', () => {
        const food = aGuide([
            aGuideRow(10, { first: 200 }),
            aGuideRow(14, { first: 290 }),
            aGuideRow(8, { first: 50 }),
        ]);

        expect(guideGramsAt(food, 'first', 12)).toEqual({ grams: 245, isEstimate: false });
    });

    it('extends the line through the two lightest rows below the guide, as an estimate', () => {
        const reading = guideGramsAt(APPETITE_CONTROL_CARE, 'low', 8);

        expect(reading?.grams).toBeCloseTo(46.1, 1);
        expect(reading?.isEstimate).toBe(true);
    });

    it('extends the line through the two heaviest rows above the guide, as an estimate', () => {
        // Satiety Support's 11 to 13 lb line, extended to 19 lb, gives 405 g.
        const food = aGuide([
            aGuideRow(13, { first: 300 }),
            aGuideRow(11, { first: 265 }),
            aGuideRow(4.4, { first: 140 }),
        ]);

        expect(guideGramsAt(food, 'first', 19)).toEqual({ grams: 405, isEstimate: true });
    });

    it('reads no line from a guide of one row, away from that row', () => {
        const food = aGuide([aGuideRow(11, { first: 50 })]);

        expect(guideGramsAt(food, 'first', 11)).toEqual({ grams: 50, isEstimate: false });
        expect(guideGramsAt(food, 'first', 12)).toBeUndefined();
    });

    it('reads no grams when the row at the Measured weight, or a row the line goes through, lacks the column', () => {
        const rows = [aGuideRow(10, { first: 100 }), aGuideRow(12, { second: 120 }), aGuideRow(14, { first: 140 })];

        expect(guideGramsAt(aGuide(rows), 'first', 12)).toBeUndefined();
        expect(guideGramsAt(aGuide(rows), 'first', 11)).toBeUndefined();
        expect(guideGramsAt(aGuide(rows), 'first', 15)).toBeUndefined();
    });

    it.each([4.4, 11, 19])('reads no grams for a food with no Feeding guide, at %d lb', (lb) => {
        expect(guideGramsAt(aFood({ guide: undefined }), 'low', lb)).toBeUndefined();
    });
});
