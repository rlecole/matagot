import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { addOfferedWetFood, chooseServingTime, removeWetFood, wetFoodsShown } from './wetFoods';
import { aPellets } from './mocks/aPellets';

const BY_ACTIVITY = aFood({ id: 'by-activity', name: 'By Activity', kind: 'wet' });
const NAMED_COLUMNS = aFood({
    id: 'named-columns',
    name: 'Named Columns',
    kind: 'wet',
    guide: {
        columns: ['Weight Loss', 'Post Weight-loss Maintenance', 'Senior Care'],
        rows: [
            { lb: 11, grams: { 'Post Weight-loss Maintenance': 265, 'Senior Care': 300 } },
            { lb: 13, grams: { 'Weight Loss': 285, 'Post Weight-loss Maintenance': 300 } },
        ],
    },
});
const CATALOG = [BY_ACTIVITY, NAMED_COLUMNS, aFood({ id: 'pellets' }), aFood({ id: 'eaten', kind: 'wet' })];

const EATEN = aWetFood({ foodId: 'eaten', dailyQuarterCans: 3, servingTime: 'both' });

describe('addOfferedWetFood', () => {
    it('adds a Wet food offered to the Cat at no Can, served at the evening Meal only, on its first column', () => {
        expect(addOfferedWetFood(aCat({ wetFoods: [EATEN] }), CATALOG, 'by-activity')?.wetFoods).toEqual([
            EATEN,
            { foodId: 'by-activity', column: 'low', dailyQuarterCans: 0, servingTime: 'evening' },
        ]);
    });

    it('starts a food whose guide names its columns on the first one its guide gives on every row', () => {
        expect(addOfferedWetFood(aCat(), CATALOG, 'named-columns')?.wetFoods).toEqual([
            {
                foodId: 'named-columns',
                column: 'Post Weight-loss Maintenance',
                dailyQuarterCans: 0,
                servingTime: 'evening',
            },
        ]);
    });

    it('adds a food with no Feeding guide with no column at all', () => {
        const catalog = [aFood({ id: 'no-guide', kind: 'wet', guide: undefined })];

        expect(addOfferedWetFood(aCat(), catalog, 'no-guide')?.wetFoods).toEqual([
            { foodId: 'no-guide', dailyQuarterCans: 0, servingTime: 'evening' },
        ]);
    });

    it('adds nothing for a food not offered: eaten already, Pellets or unknown', () => {
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'by-activity' })] });
        for (const foodId of ['by-activity', 'pellets', 'gone']) {
            expect(addOfferedWetFood(cat, CATALOG, foodId)).toBeUndefined();
        }
    });
});

describe('removeWetFood', () => {
    it('removes one Wet food and keeps the others', () => {
        const kept = aWetFood({ foodId: 'kept' });
        expect(removeWetFood(aCat({ wetFoods: [EATEN, kept] }), 'eaten').wetFoods).toEqual([kept]);
    });
});

describe('chooseServingTime', () => {
    const eating = aCat({ wetFoods: [EATEN, aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2 })] });

    it('sets the Serving time of one Wet food, its Cans and the other foods unchanged', () => {
        expect(chooseServingTime(eating, 'by-activity', 'morning')?.wetFoods).toEqual([
            EATEN,
            aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2, servingTime: 'morning' }),
        ]);
        expect(chooseServingTime(eating, 'by-activity', 'both')?.wetFoods[1]).toHaveProperty('servingTime', 'both');
    });

    it('leaves the daily grams of the Pellets unchanged', () => {
        const pellets = [aPellets({ foodId: 'pellets', dailyGrams: 52 })];
        const cat = aCat({ pellets, wetFoods: [aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2 })] });

        expect(chooseServingTime(cat, 'by-activity', 'morning')?.pellets).toEqual(pellets);
    });

    it('refuses a value that is not a Serving time', () => {
        expect(chooseServingTime(eating, 'by-activity', 'noon')).toBeUndefined();
    });
});

describe('wetFoodsShown', () => {
    it('shows each Wet food by name with its Cans, Serving time, column and the columns its guide offers', () => {
        const cat = aCat({
            wetFoods: [
                aWetFood({ foodId: 'by-activity', column: 'normal', dailyQuarterCans: 2, servingTime: 'both' }),
                aWetFood({ foodId: 'named-columns', column: 'Post Weight-loss Maintenance', dailyQuarterCans: 1 }),
            ],
        });
        expect(wetFoodsShown(cat, CATALOG)).toEqual([
            {
                foodId: 'by-activity',
                name: 'By Activity',
                column: 'normal',
                dailyQuarterCans: 2,
                servingTime: 'both',
                columnChoices: [
                    { column: 'low', label: 'low activity' },
                    { column: 'normal', label: 'normal activity' },
                ],
            },
            {
                foodId: 'named-columns',
                name: 'Named Columns',
                column: 'Post Weight-loss Maintenance',
                dailyQuarterCans: 1,
                servingTime: 'evening',
                columnChoices: [],
            },
        ]);
    });

    it('shows a food that left the Food catalog by its identifier, with no column offered', () => {
        expect(wetFoodsShown(aCat({ wetFoods: [aWetFood({ foodId: 'gone', dailyQuarterCans: 3 })] }), CATALOG)).toEqual(
            [
                {
                    foodId: 'gone',
                    name: 'gone',
                    dailyQuarterCans: 3,
                    servingTime: 'evening',
                    columnChoices: [],
                },
            ],
        );
    });
});
