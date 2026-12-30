import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { pelletsShown, wetFoodsShown } from './foodsShown';

describe('pelletsShown', () => {
    const CATALOG = [aFood({ id: 'pellets-1', name: 'Pellets 1' })];

    it('gives each pellet food its name, daily grams, Serving time, column and the columns its guide offers', () => {
        const cat = aCat({
            pellets: [
                { foodId: 'pellets-1', column: 'normal', dailyGrams: 26, servingTime: 'morning' },
                { foodId: 'pellets-2', dailyGrams: 24 },
            ],
        });

        expect(pelletsShown(cat, CATALOG)).toEqual([
            {
                foodId: 'pellets-1',
                name: 'Pellets 1',
                column: 'normal',
                dailyGrams: 26,
                servingTime: 'morning',
                columnChoices: [
                    { column: 'low', label: 'low activity' },
                    { column: 'normal', label: 'normal activity' },
                ],
            },
            {
                foodId: 'pellets-2',
                name: 'pellets-2',
                dailyGrams: 24,
                servingTime: 'both',
                columnChoices: [],
            },
        ]);
    });
});

describe('wetFoodsShown', () => {
    const CATALOG = [
        aFood({ id: 'by-activity', name: 'By Activity', kind: 'wet' }),
        aFood({
            id: 'named-columns',
            name: 'Named Columns',
            kind: 'wet',
            guide: {
                columns: ['Weight Loss', 'Post Weight-loss Maintenance'],
                rows: [
                    { lb: 11, grams: { 'Post Weight-loss Maintenance': 265 } },
                    { lb: 13, grams: { 'Weight Loss': 285, 'Post Weight-loss Maintenance': 300 } },
                ],
            },
        }),
    ];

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
