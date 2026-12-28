import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import type { Food } from './food';
import { activityLevelsOffered, foodsOfferedToAdd, referenceWeightsOffered } from './choicesOffered';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { expectRefusalNaming } from './mocks/expectRefusalNaming';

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

const catEatingBoth = (activityLevel: Cat['activityLevel']): Cat =>
    aCat({
        activityLevel,
        pellets: [{ foodId: 'eleven-and-thirteen', dailyGrams: 50 }],
        wetFoods: [
            { foodId: 'seven-to-thirteen', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 0 },
        ],
    });

describe('referenceWeightsOffered', () => {
    it('offers every weight the catalog publishes, once each and in order, to a Cat with no food', () => {
        expect(referenceWeightsOffered(aCat(), CATALOG)).toEqual([7, 11, 13]);
    });

    it('offers only the weights at which every one of its foods has a Program, in its column', () => {
        expect(referenceWeightsOffered(catEatingBoth('low'), CATALOG)).toEqual([11, 13]);
        expect(referenceWeightsOffered(catEatingBoth('normal'), CATALOG)).toEqual([]);
    });
});

describe('a Cat with a food that has no Program for it', () => {
    it('is refused, naming the food, when the food left the Food catalog', () => {
        const cat = aCat({ pellets: [{ foodId: 'gone-food', dailyGrams: 50 }] });
        expectRefusalNaming(/gone-food/, () => referenceWeightsOffered(cat, CATALOG));
        expectRefusalNaming(/gone-food/, () => activityLevelsOffered(cat, CATALOG));
        expectRefusalNaming(/gone-food/, () => foodsOfferedToAdd(cat, CATALOG, 'wet'));
    });

    it('is refused, naming the food, when a food is listed under the wrong kind', () => {
        const wetFood = aFood({ id: 'wet-food', name: 'Wet food', kind: 'wet' });
        const cat = aCat({ pellets: [{ foodId: 'wet-food', dailyGrams: 50 }] });
        expectRefusalNaming(/Wet food/, () => referenceWeightsOffered(cat, [wetFood]));
    });

    it('is refused, naming the food, when Pellets are listed as a Wet food', () => {
        const pellets = aFood({ id: 'pellets', name: 'Pellets food' });
        const cat = aCat({ wetFoods: [{ foodId: 'pellets', morningQuarterCans: 0, eveningQuarterCans: 0 }] });
        expectRefusalNaming(/Pellets food/, () => referenceWeightsOffered(cat, [pellets]));
    });
});

describe('activityLevelsOffered', () => {
    it('offers every Activity level to a Cat with no food organised by activity', () => {
        const cat = aCat({
            wetFoods: [
                { foodId: 'seven-to-thirteen', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 0 },
            ],
        });
        expect(activityLevelsOffered(cat, CATALOG)).toEqual(['low', 'normal', 'high']);
    });

    it('offers only the Activity levels every food organised by activity publishes at its Reference weight', () => {
        const normalAtEleven = aFood({
            id: 'normal-at-eleven',
            kind: 'wet',
            guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 200, normal: 250, high: 300 } }] },
        });
        const cat = aCat({
            referenceWeightLb: 11,
            pellets: [{ foodId: 'low-and-normal', dailyGrams: 50 }],
            wetFoods: [{ foodId: 'normal-at-eleven', morningQuarterCans: 0, eveningQuarterCans: 0 }],
        });
        const lowAndNormal = aFood({
            id: 'low-and-normal',
            guide: {
                columns: 'activity',
                rows: [
                    { lb: 11, grams: { low: 50, normal: 62 } },
                    { lb: 13, grams: { high: 80 } },
                ],
            },
        });
        expect(activityLevelsOffered(cat, [lowAndNormal, normalAtEleven])).toEqual(['low', 'normal']);
    });
});

describe('foodsOfferedToAdd', () => {
    const lowAtEleven = (id: string, kind: Food['kind']): Food =>
        aFood({ id, kind, guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 50 } }] } });
    const namedAtEleven = (id: string, kind: Food['kind']): Food =>
        aFood({
            id,
            kind,
            guide: { columns: ['Weight Loss', 'Maintenance'], rows: [{ lb: 11, grams: { 'Weight Loss': 200 } }] },
        });
    const catalog = [
        lowAtEleven('pellets-eaten', 'pellets'),
        lowAtEleven('pellets-to-add', 'pellets'),
        namedAtEleven('pellets-with-no-column', 'pellets'),
        lowAtEleven('wet-eaten', 'wet'),
        lowAtEleven('wet-to-add', 'wet'),
        namedAtEleven('wet-with-a-column', 'wet'),
        ELEVEN_AND_THIRTEEN,
        aFood({ id: 'normal-only', guide: { columns: 'activity', rows: [{ lb: 11, grams: { normal: 62 } }] } }),
        aFood({
            id: 'wet-at-thirteen',
            kind: 'wet',
            guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 9 } }] },
        }),
    ];
    const cat = aCat({
        referenceWeightLb: 11,
        activityLevel: 'low',
        pellets: [{ foodId: 'pellets-eaten', dailyGrams: 50 }],
        wetFoods: [{ foodId: 'wet-eaten', morningQuarterCans: 0, eveningQuarterCans: 0 }],
    });
    const idsOffered = (kind: Food['kind']): readonly string[] =>
        foodsOfferedToAdd(cat, catalog, kind).map(({ id }) => id);

    it('offers the Pellets with a Program for the Cat, in its Activity level, that it does not already eat', () => {
        expect(idsOffered('pellets')).toEqual(['pellets-to-add', 'eleven-and-thirteen']);
    });

    it('offers the Wet foods with a Program for the Cat in one of their columns that it does not already eat', () => {
        expect(idsOffered('wet')).toEqual(['wet-to-add', 'wet-with-a-column']);
    });

    it.each([8.8, 11, 13])('offers Dental Care among the three shipped Pellets to a Cat at %s lb', (lb) => {
        const offered = foodsOfferedToAdd(aCat({ referenceWeightLb: lb }), parseFoodCatalog(shippedCatalog), 'pellets');

        expect(offered).toHaveLength(3);
        expect(offered.map(({ id }) => id)).toContain('dental-care');
    });
});
