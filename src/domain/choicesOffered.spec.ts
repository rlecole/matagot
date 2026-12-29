import { describe, expect, it } from 'vitest';
import type { Food } from './food';
import { columnsOffered, foodsOfferedToAdd } from './choicesOffered';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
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

describe('a Cat with a food that is not in the Food catalog', () => {
    it('is refused, naming the food, when the food left the Food catalog', () => {
        const cat = aCat({ pellets: [{ foodId: 'gone-food', dailyGrams: 50 }] });
        expectRefusalNaming(/gone-food/, () => foodsOfferedToAdd(cat, CATALOG, 'wet'));
    });

    it('is refused, naming the food, when a food is listed under the wrong kind', () => {
        const wetFood = aFood({ id: 'wet-food', name: 'Wet food', kind: 'wet' });
        const cat = aCat({ pellets: [{ foodId: 'wet-food', dailyGrams: 50 }] });
        expectRefusalNaming(/Wet food/, () => foodsOfferedToAdd(cat, [wetFood], 'wet'));
    });

    it('is refused, naming the food, when Pellets are listed as a Wet food', () => {
        const pellets = aFood({ id: 'pellets', name: 'Pellets food' });
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'pellets' })] });
        expectRefusalNaming(/Pellets food/, () => foodsOfferedToAdd(cat, [pellets], 'pellets'));
    });
});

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

describe('foodsOfferedToAdd', () => {
    const catalog = [
        aFood({ id: 'pellets-eaten' }),
        aFood({ id: 'pellets-with-no-guide', guide: undefined }),
        ELEVEN_AND_THIRTEEN,
        aFood({ id: 'normal-only', guide: { columns: 'activity', rows: [{ lb: 11, grams: { normal: 62 } }] } }),
        aFood({ id: 'wet-eaten', kind: 'wet' }),
        aFood({ id: 'wet-with-no-guide', kind: 'wet', guide: undefined }),
        SEVEN_TO_THIRTEEN,
    ];
    const cat = aCat({
        pellets: [{ foodId: 'pellets-eaten', dailyGrams: 50 }],
        wetFoods: [aWetFood({ foodId: 'wet-eaten' })],
    });
    const idsOffered = (kind: Food['kind']): readonly string[] =>
        foodsOfferedToAdd(cat, catalog, kind).map(({ id }) => id);

    it('offers every Pellets the Cat does not eat yet, whatever its guide and the Cat', () => {
        expect(idsOffered('pellets')).toEqual(['pellets-with-no-guide', 'eleven-and-thirteen', 'normal-only']);
    });

    it('offers every Wet food the Cat does not eat yet, whatever its guide and the Cat', () => {
        expect(idsOffered('wet')).toEqual(['wet-with-no-guide', 'seven-to-thirteen']);
    });

    it('offers a New Cat with no food every Pellets and every Wet food of the shipped catalog', () => {
        const shipped = parseFoodCatalog(shippedCatalog);
        const idsOfKind = (kind: Food['kind']) => shipped.filter((food) => food.kind === kind).map(({ id }) => id);

        expect(foodsOfferedToAdd(aCat(), shipped, 'pellets').map(({ id }) => id)).toEqual(idsOfKind('pellets'));
        expect(foodsOfferedToAdd(aCat(), shipped, 'wet').map(({ id }) => id)).toEqual(idsOfKind('wet'));
    });
});
