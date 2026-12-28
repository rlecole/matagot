import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { addOfferedPellets, changeDailyGrams, dailyGramsIn, pelletsShown, removePellets } from './pellets';

const eating = (...grams: number[]): Cat =>
    aCat({ pellets: grams.map((dailyGrams, index) => ({ foodId: `pellets-${index + 1}`, dailyGrams })) });

describe('addOfferedPellets', () => {
    const CATALOG = [
        aFood({ id: 'pellets-1' }),
        aFood({ id: 'offered' }),
        aFood({ id: 'heavier', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } }),
        aFood({ id: 'wet', kind: 'wet' }),
    ];

    it('adds a pellet food offered to the Cat at 0 g, the other foods unchanged', () => {
        expect(addOfferedPellets(eating(30), CATALOG, 'offered')?.pellets).toEqual([
            { foodId: 'pellets-1', dailyGrams: 30 },
            { foodId: 'offered', dailyGrams: 0 },
        ]);
    });

    it('adds nothing for a food not offered: eaten already, with no Program, a Wet food or unknown', () => {
        for (const foodId of ['pellets-1', 'heavier', 'wet', 'gone']) {
            expect(addOfferedPellets(eating(30), CATALOG, foodId)).toBeUndefined();
        }
    });
});

describe('removePellets', () => {
    it('removes one pellet food, the others keeping their grams', () => {
        expect(removePellets(eating(26, 24, 5), 'pellets-2').pellets).toEqual([
            { foodId: 'pellets-1', dailyGrams: 26 },
            { foodId: 'pellets-3', dailyGrams: 5 },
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
        expect(dailyGramsIn(' 0 ')).toBe(0);
        expect(dailyGramsIn('052')).toBe(52);
    });

    it('reads an empty field as 0 g', () => {
        expect(dailyGramsIn('')).toBe(0);
        expect(dailyGramsIn('  ')).toBe(0);
    });

    it.each(['52.5', '52,5', 'abc', '-5', '1e3', '5 2', '+52'])('refuses %j, which is not whole grams', (text) => {
        expect(dailyGramsIn(text)).toBe('refused');
    });
});

describe('changeDailyGrams', () => {
    it("changes only that pellet food's daily grams", () => {
        expect(changeDailyGrams(eating(26, 24), 'pellets-2', '30')?.pellets).toEqual([
            { foodId: 'pellets-1', dailyGrams: 26 },
            { foodId: 'pellets-2', dailyGrams: 30 },
        ]);
    });

    it('leaves the Cat as it is when the grams typed are refused', () => {
        expect(changeDailyGrams(eating(26, 24), 'pellets-2', '3.5')).toBeUndefined();
    });
});

describe('pelletsShown', () => {
    const CATALOG = [aFood({ id: 'pellets-1', name: 'Pellets 1' })];

    it('gives each pellet food its name and daily grams, by its identifier when it left the Food catalog', () => {
        expect(pelletsShown(eating(26, 24), CATALOG)).toEqual([
            { foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 26 },
            { foodId: 'pellets-2', name: 'pellets-2', dailyGrams: 24 },
        ]);
    });
});
