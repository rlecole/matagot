import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aWetFood } from './mocks/aWetFood';
import { addOfferedWetFood, chooseColumn, removeWetFood, wetFoodsShown } from './wetFoods';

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
const CATALOG = [
    BY_ACTIVITY,
    NAMED_COLUMNS,
    aFood({ id: 'heavier', kind: 'wet', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } }),
    aFood({ id: 'pellets' }),
    aFood({ id: 'eaten', kind: 'wet' }),
];

const EATEN = aWetFood({ foodId: 'eaten', morningQuarterCans: 1, eveningQuarterCans: 2 });

describe('addOfferedWetFood', () => {
    it('adds a Wet food offered to the Cat at no Can in the morning and none in the evening', () => {
        expect(addOfferedWetFood(aCat({ wetFoods: [EATEN] }), CATALOG, 'by-activity')?.wetFoods).toEqual([
            EATEN,
            { foodId: 'by-activity', morningQuarterCans: 0, eveningQuarterCans: 0 },
        ]);
    });

    it('adds a food whose guide is by activity with no column at all', () => {
        expect(addOfferedWetFood(aCat(), CATALOG, 'by-activity')?.wetFoods[0]).not.toHaveProperty('column');
    });

    it("chooses the first column of a guide not by activity that has a Program at the Cat's Reference weight", () => {
        expect(addOfferedWetFood(aCat({ referenceWeightLb: 11 }), CATALOG, 'named-columns')?.wetFoods).toEqual([
            {
                foodId: 'named-columns',
                column: 'Post Weight-loss Maintenance',
                morningQuarterCans: 0,
                eveningQuarterCans: 0,
            },
        ]);
        expect(
            addOfferedWetFood(aCat({ referenceWeightLb: 13 }), CATALOG, 'named-columns')?.wetFoods[0],
        ).toHaveProperty('column', 'Weight Loss');
    });

    it('adds nothing for a food not offered: eaten already, with no Program, Pellets or unknown', () => {
        const cat = aCat({ wetFoods: [aWetFood({ foodId: 'by-activity' })] });
        for (const foodId of ['by-activity', 'heavier', 'pellets', 'gone']) {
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
                morningQuarterCans: 1,
                eveningQuarterCans: 3,
            }),
        ],
    });

    it('sets the column of one Wet food, its Cans and the other foods unchanged', () => {
        expect(chooseColumn(eatingNamed, CATALOG, 'named-columns', 'Senior Care')?.wetFoods).toEqual([
            EATEN,
            { foodId: 'named-columns', column: 'Senior Care', morningQuarterCans: 1, eveningQuarterCans: 3 },
        ]);
    });

    it("refuses a column the food's guide does not name, and any column for a guide by activity", () => {
        const eatingByActivity = aCat({ wetFoods: [aWetFood({ foodId: 'by-activity' })] });
        expect(chooseColumn(eatingNamed, CATALOG, 'named-columns', 'Senior')).toBeUndefined();
        expect(chooseColumn(eatingByActivity, CATALOG, 'by-activity', 'low')).toBeUndefined();
        expect(chooseColumn(eatingNamed, CATALOG, 'gone', 'Senior Care')).toBeUndefined();
    });
});

describe('wetFoodsShown', () => {
    it("shows each Wet food by name with its Cans, and the guide's columns when it is not by activity", () => {
        const cat = aCat({
            wetFoods: [
                aWetFood({ foodId: 'by-activity', morningQuarterCans: 2 }),
                aWetFood({ foodId: 'named-columns', column: 'Senior Care', eveningQuarterCans: 1 }),
            ],
        });
        expect(wetFoodsShown(cat, CATALOG)).toEqual([
            { foodId: 'by-activity', name: 'By Activity', morningQuarterCans: 2, eveningQuarterCans: 0 },
            {
                foodId: 'named-columns',
                name: 'Named Columns',
                morningQuarterCans: 0,
                eveningQuarterCans: 1,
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
        expect(
            wetFoodsShown(
                aCat({ wetFoods: [aWetFood({ foodId: 'gone', morningQuarterCans: 1, eveningQuarterCans: 2 })] }),
                CATALOG,
            ),
        ).toEqual([{ foodId: 'gone', name: 'gone', morningQuarterCans: 1, eveningQuarterCans: 2 }]);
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
