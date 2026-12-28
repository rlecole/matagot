import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { addOfferedWetFood, chooseColumn, chooseServingTime, removeWetFood, wetFoodsShown } from './wetFoods';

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
    it('adds a Wet food offered to the Cat at no Can, served at the evening Meal only', () => {
        expect(addOfferedWetFood(aCat({ wetFoods: [EATEN] }), CATALOG, 'by-activity')?.wetFoods).toEqual([
            EATEN,
            { foodId: 'by-activity', dailyQuarterCans: 0, servingTime: 'evening' },
        ]);
    });

    it('adds a food whose guide is by activity with no column at all', () => {
        expect(addOfferedWetFood(aCat(), CATALOG, 'by-activity')?.wetFoods[0]).not.toHaveProperty('column');
    });

    it('chooses the first column a guide not by activity names', () => {
        expect(addOfferedWetFood(aCat(), CATALOG, 'named-columns')?.wetFoods).toEqual([
            { foodId: 'named-columns', column: 'Weight Loss', dailyQuarterCans: 0, servingTime: 'evening' },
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

describe('chooseColumn', () => {
    const eatingNamed = aCat({
        wetFoods: [
            EATEN,
            aWetFood({
                foodId: 'named-columns',
                column: 'Post Weight-loss Maintenance',
                dailyQuarterCans: 4,
                servingTime: 'morning',
            }),
        ],
    });

    it('sets the column of one Wet food, its Cans, its Serving time and the other foods unchanged', () => {
        expect(chooseColumn(eatingNamed, CATALOG, 'named-columns', 'Senior Care')?.wetFoods).toEqual([
            EATEN,
            { foodId: 'named-columns', column: 'Senior Care', dailyQuarterCans: 4, servingTime: 'morning' },
        ]);
    });

    it("refuses a column the food's guide does not name, and any column for a guide by activity", () => {
        const eatingByActivity = aCat({ wetFoods: [aWetFood({ foodId: 'by-activity' })] });
        expect(chooseColumn(eatingNamed, CATALOG, 'named-columns', 'Senior')).toBeUndefined();
        expect(chooseColumn(eatingByActivity, CATALOG, 'by-activity', 'low')).toBeUndefined();
        expect(chooseColumn(eatingNamed, CATALOG, 'gone', 'Senior Care')).toBeUndefined();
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
        const pellets = [{ foodId: 'pellets', dailyGrams: 52 }];
        const cat = aCat({ pellets, wetFoods: [aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2 })] });

        expect(chooseServingTime(cat, 'by-activity', 'morning')?.pellets).toEqual(pellets);
    });

    it('refuses a value that is not a Serving time', () => {
        expect(chooseServingTime(eating, 'by-activity', 'noon')).toBeUndefined();
    });
});

describe('wetFoodsShown', () => {
    it("shows each Wet food by name with its Cans and Serving time, and its guide's columns if not by activity", () => {
        const cat = aCat({
            wetFoods: [
                aWetFood({ foodId: 'by-activity', dailyQuarterCans: 2, servingTime: 'both' }),
                aWetFood({ foodId: 'named-columns', column: 'Senior Care', dailyQuarterCans: 1 }),
            ],
        });
        expect(wetFoodsShown(cat, CATALOG)).toEqual([
            { foodId: 'by-activity', name: 'By Activity', dailyQuarterCans: 2, servingTime: 'both' },
            {
                foodId: 'named-columns',
                name: 'Named Columns',
                dailyQuarterCans: 1,
                servingTime: 'evening',
                column: 'Senior Care',
                columns: ['Weight Loss', 'Post Weight-loss Maintenance', 'Senior Care'],
            },
        ]);
    });

    it('shows no column chosen when the Wet food has none', () => {
        const [shown] = wetFoodsShown(aCat({ wetFoods: [aWetFood({ foodId: 'named-columns' })] }), CATALOG);
        expect(shown).not.toHaveProperty('column');
        expect(shown).not.toHaveProperty('columnNoLongerNamed');
    });

    it('shows a column its guide no longer names apart from a column chosen', () => {
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'named-columns', column: 'Senior' })] });
        const [shown] = wetFoodsShown(cat, CATALOG);
        expect(shown).not.toHaveProperty('column');
        expect(shown).toHaveProperty('columnNoLongerNamed', 'Senior');
    });

    it('shows a food that left the Food catalog by its identifier, with no columns', () => {
        expect(wetFoodsShown(aCat({ wetFoods: [aWetFood({ foodId: 'gone', dailyQuarterCans: 3 })] }), CATALOG)).toEqual(
            [{ foodId: 'gone', name: 'gone', dailyQuarterCans: 3, servingTime: 'evening' }],
        );
    });

    it('gives no columns at all for a food that left the Food catalog or whose guide is by activity', () => {
        const cat = aCat({
            wetFoods: [aWetFood({ foodId: 'gone' }), aWetFood({ foodId: 'by-activity' })],
        });
        for (const shown of wetFoodsShown(cat, CATALOG)) {
            expect(shown).not.toHaveProperty('columns');
        }
    });
});
