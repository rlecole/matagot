import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { addOfferedWetFood, removeWetFood } from './wetFoods';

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
