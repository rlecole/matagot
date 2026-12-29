import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aPellets } from './mocks/aPellets';
import { addOfferedPellets, changeDailyGrams, dailyGramsIn, pelletsShown, removePellets } from './pellets';

const eating = (...grams: number[]): Cat =>
    aCat({ pellets: grams.map((dailyGrams, index) => ({ foodId: `pellets-${index + 1}`, dailyGrams })) });

describe('addOfferedPellets', () => {
    const CATALOG = [aFood({ id: 'pellets-1' }), aFood({ id: 'offered' }), aFood({ id: 'wet', kind: 'wet' })];

    it('adds a pellet food offered at 0 g at both Meals, on the first column of its guide, the rest unchanged', () => {
        expect(addOfferedPellets(eating(30), CATALOG, 'offered')?.pellets).toEqual([
            aPellets({ foodId: 'pellets-1', dailyGrams: 30 }),
            { foodId: 'offered', column: 'low', dailyGrams: 0, servingTime: 'both' },
        ]);
    });

    it('adds a pellet food with no Feeding guide with no column', () => {
        const catalog = [aFood({ id: 'no-guide', guide: undefined })];

        expect(addOfferedPellets(aCat(), catalog, 'no-guide')?.pellets).toStrictEqual([
            { foodId: 'no-guide', dailyGrams: 0, servingTime: 'both' },
        ]);
    });

    it('adds nothing for a food not offered: eaten already, a Wet food or unknown', () => {
        for (const foodId of ['pellets-1', 'wet', 'gone']) {
            expect(addOfferedPellets(eating(30), CATALOG, foodId)).toBeUndefined();
        }
    });
});

describe('removePellets', () => {
    it('removes one pellet food, the others keeping their grams', () => {
        expect(removePellets(eating(26, 24, 5), 'pellets-2').pellets).toEqual([
            aPellets({ foodId: 'pellets-1', dailyGrams: 26 }),
            aPellets({ foodId: 'pellets-3', dailyGrams: 5 }),
        ]);
    });

    it('keeps the Morning share when the last pellet food is removed', () => {
        const cat = aCat({ morningShare: 35, pellets: [{ foodId: 'pellets-1', dailyGrams: 30 }] });
        expect(removePellets(cat, 'pellets-1')).toMatchObject({ pellets: [], morningShare: 35 });
    });
});

describe('dailyGramsIn', () => {
    it('reads whole grams', () => {
        expect(dailyGramsIn('52')).toBe(52);
        expect(dailyGramsIn('0')).toBe(0);
    });

    it('reads an empty field as 0 g', () => {
        expect(dailyGramsIn('')).toBe(0);
    });

    it('refuses "1e3", which is not whole grams', () => {
        expect(dailyGramsIn('1e3')).toBe('refused');
    });
});

describe('changeDailyGrams', () => {
    it("changes only that pellet food's daily grams", () => {
        expect(changeDailyGrams(eating(26, 24), 'pellets-2', '30')?.pellets).toEqual([
            aPellets({ foodId: 'pellets-1', dailyGrams: 26 }),
            aPellets({ foodId: 'pellets-2', dailyGrams: 30 }),
        ]);
    });

    it('leaves the Cat as it is when the grams typed are refused', () => {
        expect(changeDailyGrams(eating(26, 24), 'pellets-2', '3.5')).toBeUndefined();
    });
});

describe('pelletsShown', () => {
    const CATALOG = [aFood({ id: 'pellets-1', name: 'Pellets 1' })];

    it('gives each pellet food its name, daily grams, column and the columns its guide offers', () => {
        const cat = aCat({
            pellets: [
                { foodId: 'pellets-1', column: 'normal', dailyGrams: 26 },
                { foodId: 'pellets-2', dailyGrams: 24 },
            ],
        });

        expect(pelletsShown(cat, CATALOG)).toEqual([
            {
                foodId: 'pellets-1',
                name: 'Pellets 1',
                column: 'normal',
                dailyGrams: 26,
                servingTime: 'both',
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
