import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { foodIn, foodNameIn, foodOrNoneOf, parseFoodCatalog } from './foodCatalog';
import { aFood } from './mocks/aFood';
import { expectRefusalNaming } from './mocks/expectRefusalNaming';
import { theShippedCatalog } from './mocks/theShippedCatalog';

const aRawFood = (fields: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: 'digestive-care',
    name: 'Digestive Care',
    kind: 'pellets',
    calorieFigure: 3659,
    guide: { columns: 'activity', rows: [{ lb: 11, low: 50, normal: 62 }] },
    ...fields,
});

const expectInvalid = (raw: unknown, message: RegExp): void => {
    const refusal = parseFoodCatalog(raw);

    expect(refusal).toBeInstanceOf(DomainError);
    expect(refusal).toHaveProperty('kind', 'invalid');
    expect(String(refusal)).toMatch(message);
};

describe('parseFoodCatalog', () => {
    it('ships the five foods in use under their identifiers, since Settings refer to a food by it', () => {
        const ids = theShippedCatalog().map(({ id }) => id);

        expect(ids).toEqual(
            expect.arrayContaining([
                'appetite-control-care',
                'digestive-care',
                'digestive-care-loaf',
                'satiety-support',
            ]),
        );
    });

    it('ships Satiety Support with its two named columns and 14 rows', () => {
        const satiety = theShippedCatalog().find(({ id }) => id === 'satiety-support');

        expect(satiety?.guide?.columns).toEqual(['Weight Loss', 'Post Weight-loss Maintenance']);
        expect(satiety?.guide?.rows).toHaveLength(14);
    });

    it('ships Dental Care as Pellets, its guide by activity as Royal Canin publishes it', () => {
        expect(theShippedCatalog().find(({ id }) => id === 'dental-care')).toEqual({
            id: 'dental-care',
            name: 'Dental Care',
            kind: 'pellets',
            calorieFigure: 3533,
            guide: {
                columns: 'activity',
                rows: [
                    { lb: 8.8, grams: { low: 45, normal: 56 } },
                    { lb: 11, grams: { low: 52, normal: 66 } },
                    { lb: 13, grams: { low: 60, normal: 75 } },
                ],
            },
        });
    });

    it('refuses a list where an object is expected', () => {
        const guide = { columns: 'activity', rows: [[11, 50]] };

        expectInvalid({ foods: [[]] }, /a food has no identifier/);
        expectInvalid({ foods: [aRawFood({ guide: [] })] }, /digestive-care has a Feeding guide that is not an object/);
        expectInvalid({ foods: [aRawFood({ guide })] }, /digestive-care.*row that is not an object/);
    });

    it('reads a food with its Calorie figure and no Feeding guide, as another brand may come', () => {
        const { guide: none, ...unguided } = aRawFood({ id: 'other-brand', name: 'Other brand', calorieFigure: 3800 });

        expect(parseFoodCatalog({ foods: [unguided] })).toEqual([
            { id: 'other-brand', name: 'Other brand', kind: 'pellets', calorieFigure: 3800 },
        ]);
    });

    it('reads a Pellets food with its identifier and its Feeding guide by Activity level', () => {
        const guide = { columns: 'activity', rows: [{ lb: 11, low: 50, normal: 62, high: 70 }] };

        expect(parseFoodCatalog({ foods: [aRawFood({ guide })] })).toEqual([
            {
                id: 'digestive-care',
                name: 'Digestive Care',
                kind: 'pellets',
                calorieFigure: 3659,
                guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 50, normal: 62, high: 70 } }] },
            },
        ]);
    });

    it('reads a Wet food with its Can size, and a guide whose columns it names', () => {
        const columns = ['Weight Loss', 'Weight Maintenance'];
        const rows = [{ lb: 11, 'Weight Loss': 250, 'Weight Maintenance': 265 }];

        expect(
            parseFoodCatalog({ foods: [aRawFood({ kind: 'wet', canGrams: 85, guide: { columns, rows } })] }),
        ).toEqual([
            expect.objectContaining({
                kind: 'wet',
                canGrams: 85,
                calorieFigure: 3659,
                guide: { columns, rows: [{ lb: 11, grams: { 'Weight Loss': 250, 'Weight Maintenance': 265 } }] },
            }),
        ]);
    });

    it('refuses a catalog that is not an object with a list of foods', () => {
        expectInvalid(null, /list of foods/);
        expectInvalid([], /list of foods/);
        expectInvalid({ foods: 'none' }, /list of foods/);
    });

    it('refuses a food with no identifier or no name', () => {
        expectInvalid({ foods: ['Digestive Care'] }, /identifier/);
        expectInvalid({ foods: [aRawFood({ id: 7 })] }, /identifier/);
        expectInvalid({ foods: [aRawFood({ name: 7 })] }, /digestive-care has no name/);
    });

    it('refuses two foods with the same identifier, since Settings refer to a food by it', () => {
        expectInvalid({ foods: [aRawFood(), aRawFood({ name: 'Other' })] }, /digestive-care.*twice/);
    });

    it('refuses a kind that is neither Pellets nor Wet food, and a Wet food with no Can size', () => {
        expectInvalid({ foods: [aRawFood({ kind: 'dry' })] }, /digestive-care.*kind/);
        expectInvalid({ foods: [aRawFood({ kind: 'wet' })] }, /digestive-care.*Can size/);
    });

    it('refuses a food with no Calorie figure, or one that is not a positive number', () => {
        expectInvalid({ foods: [aRawFood({ calorieFigure: undefined })] }, /digestive-care.*Calorie figure/);
        expectInvalid({ foods: [aRawFood({ calorieFigure: '3659' })] }, /digestive-care.*Calorie figure/);
        expectInvalid({ foods: [aRawFood({ calorieFigure: 0 })] }, /digestive-care.*Calorie figure/);
        expectInvalid({ foods: [aRawFood({ calorieFigure: -806 })] }, /digestive-care.*Calorie figure/);
    });

    it('refuses a Calorie figure that is not a whole number of kcal per kg, as the split rounds whole figures', () => {
        expectInvalid({ foods: [aRawFood({ calorieFigure: 3533.5 })] }, /digestive-care.*Calorie figure.*whole number/);
    });

    it('refuses a Can size that is not a positive whole number of grams, as the split rounds whole figures', () => {
        const wetOf = (canGrams: unknown): Record<string, unknown> => aRawFood({ kind: 'wet', canGrams });

        expectInvalid({ foods: [wetOf(85.5)] }, /digestive-care.*Can size.*whole number/);
        expectInvalid({ foods: [wetOf(0)] }, /digestive-care.*Can size/);
        expectInvalid({ foods: [wetOf(-85)] }, /digestive-care.*Can size/);
    });

    it('refuses a guide with no columns or no rows', () => {
        const rows = [{ lb: 11, low: 50 }];

        expectInvalid(
            { foods: [aRawFood({ guide: 'none' })] },
            /digestive-care has a Feeding guide that is not an object/,
        );
        expectInvalid({ foods: [aRawFood({ guide: { rows } })] }, /digestive-care.*columns/);
        expectInvalid(
            { foods: [aRawFood({ guide: { columns: ['Weight Loss', 3], rows } })] },
            /digestive-care.*columns/,
        );
        expectInvalid({ foods: [aRawFood({ guide: { columns: 'activity' } })] }, /digestive-care.*rows/);
    });

    it('refuses a guide column that is neither an Activity level nor a name the guide gives', () => {
        const byActivity = { columns: 'activity', rows: [{ lb: 11, low: 50, medium: 62 }] };
        const named = { columns: ['Weight Loss'], rows: [{ lb: 11, 'Weight Loss': 250, low: 1 }] };

        expectInvalid({ foods: [aRawFood({ guide: byActivity })] }, /digestive-care.*"medium"/);
        expectInvalid({ foods: [aRawFood({ guide: named })] }, /digestive-care.*"low"/);
    });

    it('refuses a guide row whose weight or figures are not numbers', () => {
        const guideOf = (rows: unknown): Record<string, unknown> => aRawFood({ guide: { columns: 'activity', rows } });

        expectInvalid({ foods: [guideOf(['11 lb'])] }, /digestive-care.*row that is not an object/);
        expectInvalid({ foods: [guideOf([{ lb: '11', low: 50 }])] }, /digestive-care.*weight/);
        expectInvalid({ foods: [guideOf([{ lb: 11, low: '50' }])] }, /digestive-care.*"low" figure at 11 lb/);
    });

    it('lets a failure that is not a catalog problem through, as a bug stops the page', () => {
        const bug = new Error('not a catalog problem');
        const file = {
            get foods(): never {
                throw bug;
            },
        };

        expect(() => parseFoodCatalog(file)).toThrow(bug);
    });
});

describe('foodIn', () => {
    it('gives the food of the Food catalog with that identifier', () => {
        expect(foodIn([aFood({ id: 'other' }), aFood({ id: 'digestive-care' })], 'digestive-care')).toHaveProperty(
            'id',
            'digestive-care',
        );
    });

    it('refuses, naming it, an identifier the Food catalog does not hold', () => {
        expectRefusalNaming(/gone/, () => foodIn([aFood()], 'gone'));
    });
});

describe('foodOrNoneOf', () => {
    it('gives the food of the Food catalog with that identifier, of the kind asked', () => {
        const catalog = [aFood({ id: 'other', kind: 'wet' }), aFood({ id: 'digestive-care', kind: 'pellets' })];

        expect(foodOrNoneOf(catalog, 'digestive-care', 'pellets')).toHaveProperty('id', 'digestive-care');
    });

    it('gives none for a food of the other kind, or one the Food catalog does not hold', () => {
        const catalog = [aFood({ id: 'digestive-care', kind: 'pellets' })];

        expect(foodOrNoneOf(catalog, 'digestive-care', 'wet')).toBeUndefined();
        expect(foodOrNoneOf(catalog, 'gone', 'pellets')).toBeUndefined();
    });
});

describe('foodNameIn', () => {
    it('gives the name of the food in the Food catalog', () => {
        expect(foodNameIn([aFood({ id: 'digestive-care', name: 'Digestive Care' })], 'digestive-care')).toBe(
            'Digestive Care',
        );
    });

    it('gives the identifier of a food the Food catalog does not hold', () => {
        expect(foodNameIn([aFood()], 'gone')).toBe('gone');
    });
});
