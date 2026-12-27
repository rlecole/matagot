import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';

const aRawFood = (fields: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: 'digestive-care',
    name: 'Digestive Care',
    kind: 'pellets',
    guide: { columns: 'activity', rows: [{ lb: 11, low: 50, normal: 62 }] },
    ...fields,
});

const expectInvalid = (raw: unknown, message: RegExp): void => {
    let failure: unknown;
    try {
        parseFoodCatalog(raw);
    } catch (error: unknown) {
        failure = error;
    }
    expect(failure).toBeInstanceOf(DomainError);
    expect(failure).toHaveProperty('kind', 'invalid');
    expect(String(failure)).toMatch(message);
};

describe('parseFoodCatalog', () => {
    it('reads the shipped catalog: four foods, each with its identifier and full Feeding guide', () => {
        const catalog = parseFoodCatalog(shippedCatalog);

        expect(catalog.map(({ id, kind }) => [id, kind])).toEqual([
            ['appetite-control-care', 'pellets'],
            ['digestive-care', 'pellets'],
            ['digestive-care-loaf', 'wet'],
            ['satiety-support', 'wet'],
        ]);
        expect(catalog[2]).toMatchObject({ name: 'Digestive Care Loaf in Sauce', canGrams: 85 });
        expect(catalog[1].guide).toEqual({
            columns: 'activity',
            rows: [
                { lb: 8.8, grams: { low: 43, normal: 53 } },
                { lb: 11, grams: { low: 50, normal: 62 } },
                { lb: 13, grams: { low: 57, normal: 71 } },
            ],
        });
        const satiety = catalog[3].guide;
        expect(satiety.columns).toEqual(['Weight Loss', 'Post Weight-loss Maintenance']);
        expect(satiety.rows).toHaveLength(14);
        expect(satiety.rows[8]).toEqual({ lb: 13, grams: { 'Weight Loss': 285, 'Post Weight-loss Maintenance': 300 } });
    });

    it('refuses a catalog that is not an object with a list of foods', () => {
        expectInvalid(null, /list of foods/);
        expectInvalid({ foods: 'none' }, /list of foods/);
    });

    it('refuses a food with a field the catalog does not know, such as calories', () => {
        expectInvalid({ foods: [aRawFood({ calories: 350 })] }, /digestive-care.*calories/);
    });

    it('refuses a food with no identifier or no name', () => {
        expectInvalid({ foods: [aRawFood({ id: '' })] }, /identifier/);
        expectInvalid({ foods: [aRawFood({ id: 7 })] }, /identifier/);
        expectInvalid({ foods: ['Digestive Care'] }, /identifier/);
        expectInvalid({ foods: [aRawFood({ name: 7 })] }, /digestive-care.*name/);
        expectInvalid({ foods: [aRawFood({ name: '' })] }, /digestive-care.*name/);
    });

    it('refuses two foods with the same identifier', () => {
        expectInvalid({ foods: [aRawFood(), aRawFood({ name: 'Other' })] }, /digestive-care.*twice/);
    });

    it('requires a Can size in grams for a Wet food, and none for Pellets', () => {
        expect(parseFoodCatalog({ foods: [aRawFood({ kind: 'wet', canGrams: 85 })] })[0]).toMatchObject({
            kind: 'wet',
            canGrams: 85,
        });
        expectInvalid({ foods: [aRawFood({ kind: 'wet' })] }, /digestive-care.*Can size/);
        expectInvalid({ foods: [aRawFood({ kind: 'wet', canGrams: 0 })] }, /digestive-care.*Can size/);
        expectInvalid({ foods: [aRawFood({ canGrams: 85 })] }, /digestive-care.*Can size/);
        expectInvalid({ foods: [aRawFood({ kind: 'dry' })] }, /digestive-care.*kind/);
    });

    it('refuses a guide by activity with a column that is not an Activity level', () => {
        const guide = { columns: 'activity', rows: [{ lb: 11, low: 50, medium: 62 }] };

        expectInvalid({ foods: [aRawFood({ guide })] }, /digestive-care.*medium/);
    });

    it('accepts every Activity level as a column of a guide by activity', () => {
        const guide = { columns: 'activity', rows: [{ lb: 11, low: 50, normal: 62, high: 70 }] };

        expect(parseFoodCatalog({ foods: [aRawFood({ guide })] })[0].guide.rows).toEqual([
            { lb: 11, grams: { low: 50, normal: 62, high: 70 } },
        ]);
    });

    it('requires every named column in each row of a guide that names its columns', () => {
        const columns = ['Weight Loss', 'Weight Maintenance'];
        const rows = [{ lb: 11, 'Weight Loss': 250, 'Weight Maintenance': 265 }];
        expect(parseFoodCatalog({ foods: [aRawFood({ guide: { columns, rows } })] })[0].guide).toEqual({
            columns,
            rows: [{ lb: 11, grams: { 'Weight Loss': 250, 'Weight Maintenance': 265 } }],
        });

        const missing = { columns, rows: [{ lb: 11, 'Weight Loss': 250 }] };
        expectInvalid({ foods: [aRawFood({ guide: missing })] }, /digestive-care.*Weight Maintenance/);
        const extra = { columns, rows: [{ lb: 11, 'Weight Loss': 250, 'Weight Maintenance': 265, low: 1 }] };
        expectInvalid({ foods: [aRawFood({ guide: extra })] }, /digestive-care.*low/);
        expectInvalid({ foods: [aRawFood({ guide: { columns: [], rows } })] }, /digestive-care.*columns/);
        expectInvalid(
            { foods: [aRawFood({ guide: { columns: ['Weight Loss', 3], rows } })] },
            /digestive-care.*columns/,
        );
    });

    it('refuses a guide with no rows, a row with no figure, or a weight or figure that is not positive', () => {
        const guideOf = (rows: unknown): Record<string, unknown> => aRawFood({ guide: { columns: 'activity', rows } });

        expectInvalid({ foods: [aRawFood({ guide: 'none' })] }, /digestive-care has no Feeding guide/);
        expectInvalid({ foods: [guideOf([])] }, /digestive-care.*rows/);
        expectInvalid({ foods: [guideOf(['11 lb'])] }, /digestive-care.*row that is not an object/);
        expectInvalid({ foods: [guideOf([{ lb: 11 }])] }, /digestive-care.*11 lb/);
        expectInvalid({ foods: [guideOf([{ lb: 0, low: 50 }])] }, /digestive-care.*weight/);
        expectInvalid({ foods: [guideOf([{ lb: 11, low: -1 }])] }, /digestive-care.*low/);
        expectInvalid({ foods: [guideOf([{ lb: 11, low: '50' }])] }, /digestive-care.*low/);
    });

    it('refuses a guide that gives the same weight twice', () => {
        const rows = [
            { lb: 11, low: 50 },
            { lb: 11, low: 51 },
        ];

        expectInvalid({ foods: [aRawFood({ guide: { columns: 'activity', rows } })] }, /digestive-care.*11 lb.*twice/);
    });
});
