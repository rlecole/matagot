import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aPellets } from './mocks/aPellets';
import { theShippedCatalog } from './mocks/theShippedCatalog';
import { workedCatB } from './mocks/workedCats';
import {
    addOfferedPellets,
    changeDailyGrams,
    dailyGramsIn,
    pelletsShown,
    removePellets,
    withDailyGrams,
    withPercentOfTarget,
} from './pellets';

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

describe('withDailyGrams', () => {
    it("changes only that pellet food's daily grams", () => {
        expect(withDailyGrams(eating(26, 24), 'pellets-2', 30).pellets).toEqual([
            aPellets({ foodId: 'pellets-1', dailyGrams: 26 }),
            aPellets({ foodId: 'pellets-2', dailyGrams: 30 }),
        ]);
    });
});

describe('withPercentOfTarget', () => {
    const SHIPPED_CATALOG = theShippedCatalog();

    // Appetite Control Care is 3302 kcal/kg.
    const CAT_B_AT_225 = workedCatB({ calorieTarget: 225 });

    // Every food is 1000 kcal/kg: at a Calorie target of 5, each percent is 0.05 g.
    const CATALOG = [aFood({ id: 'pellets-1' }), aFood({ id: 'pellets-2' })];
    const AT_5 = aCat({
        calorieTarget: 5,
        pellets: [aPellets({ foodId: 'pellets-1', dailyGrams: 26 }), aPellets({ foodId: 'pellets-2', dailyGrams: 24 })],
    });

    it.each([
        { percent: 40, grams: 27 },
        { percent: 30, grams: 20 },
        { percent: 0, grams: 0 },
        // 337.5 kcal at 3302 kcal/kg: 102.2 g.
        { percent: 150, grams: 102 },
    ])('gives Cat B, at a target of 225, $grams g of Appetite Control Care for $percent%', ({ percent, grams }) => {
        const changed = withPercentOfTarget(CAT_B_AT_225, SHIPPED_CATALOG, 'appetite-control-care', percent);

        expect(changed?.pellets[0]?.dailyGrams).toBe(grams);
    });

    it('changes only the food the percent is given for', () => {
        expect(withPercentOfTarget(AT_5, CATALOG, 'pellets-2', 40)?.pellets).toStrictEqual([
            aPellets({ foodId: 'pellets-1', dailyGrams: 26 }),
            aPellets({ foodId: 'pellets-2', dailyGrams: 2 }),
        ]);
    });

    it('gives the whole gram, a half up', () => {
        // 0.5 g and 1.5 g.
        expect(withPercentOfTarget(AT_5, CATALOG, 'pellets-1', 10)?.pellets[0]?.dailyGrams).toBe(1);
        expect(withPercentOfTarget(AT_5, CATALOG, 'pellets-1', 30)?.pellets[0]?.dailyGrams).toBe(2);
    });

    it('keeps an exact half gram exact whatever the Calorie figure', () => {
        // 68% of 190 kcal is 129.2 kcal: 42.5 g at 3040 kcal/kg.
        const cat = aCat({ calorieTarget: 190, pellets: [aPellets({ foodId: 'pellets-1', dailyGrams: 1 })] });
        const catalog = [aFood({ id: 'pellets-1', calorieFigure: 3040 })];

        expect(withPercentOfTarget(cat, catalog, 'pellets-1', 68)?.pellets[0]?.dailyGrams).toBe(43);
    });

    it('changes nothing for a Cat with no Calorie target', () => {
        expect(withPercentOfTarget(workedCatB(), SHIPPED_CATALOG, 'appetite-control-care', 40)).toBeUndefined();
    });

    it('changes nothing for a food that has left the Food catalog, or that it holds as a Wet food', () => {
        const catalog = [aFood({ id: 'pellets-1', kind: 'wet' })];

        expect(withPercentOfTarget(AT_5, catalog, 'pellets-1', 40)).toBeUndefined();
        expect(withPercentOfTarget(AT_5, catalog, 'pellets-2', 40)).toBeUndefined();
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
