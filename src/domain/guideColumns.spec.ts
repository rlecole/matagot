import { describe, expect, it } from 'vitest';
import { chooseColumn, columnChoicesOf, columnsOffered, columnsToChooseFrom } from './guideColumns';
import { theShippedCatalog } from './mocks/theShippedCatalog';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { MAINTENANCE } from './mocks/workedCats';
import { aPellets } from './mocks/aPellets';

const CATALOG = [
    ...theShippedCatalog(),
    aFood({ id: 'no-guide', guide: undefined }),
    aFood({
        id: 'named-pellets',
        guide: { columns: ['Weight Loss'], rows: [{ lb: 11, grams: { 'Weight Loss': 40 } }] },
    }),
];

describe('columnsOffered', () => {
    it('offers the Activity levels a guide by activity gives on every one of its rows, from low to high', () => {
        const highAtThirteenOnly = aFood({
            guide: {
                columns: 'activity',
                rows: [
                    { lb: 11, grams: { normal: 62, low: 50 } },
                    { lb: 13, grams: { high: 80, normal: 75, low: 60 } },
                ],
            },
        });

        expect(columnsOffered(highAtThirteenOnly)).toEqual(['low', 'normal']);
    });

    it('offers the columns a guide names and gives on every one of its rows, in the order it names them', () => {
        const lossAtSevenOnly = aFood({
            guide: {
                columns: ['Weight Loss', 'Senior Care', 'Post Weight-loss Maintenance'],
                rows: [
                    { lb: 7, grams: { 'Weight Loss': 140, 'Post Weight-loss Maintenance': 160, 'Senior Care': 150 } },
                    { lb: 11, grams: { 'Post Weight-loss Maintenance': 250, 'Senior Care': 240 } },
                ],
            },
        });

        expect(columnsOffered(lossAtSevenOnly)).toEqual(['Senior Care', 'Post Weight-loss Maintenance']);
    });

    it('offers no column for a food with no Feeding guide', () => {
        expect(columnsOffered(aFood({ guide: undefined }))).toEqual([]);
    });
});

describe('columnsToChooseFrom', () => {
    it('gives the columns offered when there are two or more', () => {
        const twoColumns = aFood({
            guide: {
                columns: ['Weight Loss', 'Senior Care'],
                rows: [{ lb: 11, grams: { 'Weight Loss': 40, 'Senior Care': 50 } }],
            },
        });

        expect(columnsToChooseFrom(twoColumns)).toEqual(['Weight Loss', 'Senior Care']);
    });

    it('gives none for a guide that offers a single column, or a food with no Feeding guide', () => {
        const singleColumn = aFood({
            guide: {
                columns: ['Weight Loss', 'Senior Care'],
                rows: [
                    { lb: 11, grams: { 'Weight Loss': 40, 'Senior Care': 50 } },
                    { lb: 13, grams: { 'Weight Loss': 45 } },
                ],
            },
        });

        expect(columnsToChooseFrom(singleColumn)).toEqual([]);
        expect(columnsToChooseFrom(aFood({ guide: undefined }))).toEqual([]);
    });
});

describe('columnChoicesOf', () => {
    it('offers the Activity levels of a guide by activity as low and normal activity', () => {
        // The shipped guides by activity give low and normal only.
        expect(columnChoicesOf(CATALOG, 'digestive-care')).toEqual([
            { column: 'low', label: 'low activity' },
            { column: 'normal', label: 'normal activity' },
        ]);
    });

    it('offers the columns a guide names by their own names', () => {
        expect(columnChoicesOf(CATALOG, 'satiety-support')).toEqual([
            { column: 'Weight Loss', label: 'Weight Loss' },
            { column: MAINTENANCE, label: MAINTENANCE },
        ]);
    });

    it('offers no choice for a guide of a single column, a food with no Feeding guide or a food gone', () => {
        expect(columnChoicesOf(CATALOG, 'named-pellets')).toEqual([]);
        expect(columnChoicesOf(CATALOG, 'no-guide')).toEqual([]);
        expect(columnChoicesOf(CATALOG, 'gone')).toEqual([]);
    });
});

describe('chooseColumn', () => {
    const cat = aCat({
        pellets: [
            { foodId: 'digestive-care', column: 'low', dailyGrams: 30 },
            { foodId: 'appetite-control-care', column: 'low', dailyGrams: 20 },
        ],
        wetFoods: [aWetFood({ foodId: 'satiety-support', column: MAINTENANCE, dailyQuarterCans: 4 })],
    });

    it('sets the column of one pellet food, the other foods unchanged', () => {
        expect(chooseColumn(cat, CATALOG, 'appetite-control-care', 'normal')).toEqual({
            ...cat,
            pellets: [
                aPellets({ foodId: 'digestive-care', column: 'low', dailyGrams: 30 }),
                aPellets({ foodId: 'appetite-control-care', column: 'normal', dailyGrams: 20 }),
            ],
        });
    });

    it('sets the column of one Wet food, its Cans and the other foods unchanged', () => {
        expect(chooseColumn(cat, CATALOG, 'satiety-support', 'Weight Loss')).toEqual({
            ...cat,
            wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'Weight Loss', dailyQuarterCans: 4 })],
        });
    });

    it("refuses a column the food's guide does not give on every row, and a food gone from the Food catalog", () => {
        // The shipped guides by activity give no high column.
        expect(chooseColumn(cat, CATALOG, 'digestive-care', 'high')).toBeUndefined();
        expect(chooseColumn(cat, CATALOG, 'satiety-support', 'normal')).toBeUndefined();
        expect(chooseColumn(cat, CATALOG, 'gone', 'low')).toBeUndefined();
    });
});
