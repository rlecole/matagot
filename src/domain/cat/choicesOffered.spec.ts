import { describe, expect, it } from 'vitest';
import type { Food } from '@/domain/food/food';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { foodsOfferedToAdd } from './choicesOffered';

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
    it('is offered none when the food left the Food catalog', () => {
        const cat = aCat({ pellets: [{ foodId: 'gone-food', dailyGrams: 50 }] });

        expect(foodsOfferedToAdd(cat, CATALOG, 'wet')).toEqual([]);
    });

    it('is offered none when a Wet food is eaten as Pellets', () => {
        const wetFood = aFood({ id: 'wet-food', kind: 'wet' });
        const cat = aCat({ pellets: [{ foodId: 'wet-food', dailyGrams: 50 }] });

        expect(foodsOfferedToAdd(cat, [wetFood, SEVEN_TO_THIRTEEN], 'wet')).toEqual([]);
    });

    it('is offered none when Pellets are eaten as a Wet food', () => {
        const pellets = aFood({ id: 'pellets' });
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'pellets' })] });

        expect(foodsOfferedToAdd(cat, [pellets, ELEVEN_AND_THIRTEEN], 'pellets')).toEqual([]);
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
        const shipped = theShippedCatalog();
        const idsOfKind = (kind: Food['kind']) => shipped.filter((food) => food.kind === kind).map(({ id }) => id);

        expect(foodsOfferedToAdd(aCat(), shipped, 'pellets').map(({ id }) => id)).toEqual(idsOfKind('pellets'));
        expect(foodsOfferedToAdd(aCat(), shipped, 'wet').map(({ id }) => id)).toEqual(idsOfKind('wet'));
    });
});
