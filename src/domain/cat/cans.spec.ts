import { describe, expect, it } from 'vitest';
import { daysCaloriesServed } from '@/domain/calories/daysCalories';
import { theShippedCatalog } from '@/domain/mocks/theShippedCatalog';
import { mealsServed } from '@/domain/ration/mealsServed';
import { aCat } from '@/domain/mocks/aCat';
import { aPellets } from '@/domain/mocks/aPellets';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { workedCatA, CAT_A_WET_FOOD, workedCatB, CAT_B_WET_FOOD } from '@/domain/mocks/workedCats';
import type { Cat } from './cat';
import { type CanStep, doesCatEatWetFoodAndPellets, stepCans } from './cans';

const CATALOG = theShippedCatalog();

const eatingCans = (dailyQuarterCans: number) =>
    aCat({
        wetFoods: [
            aWetFood({ foodId: 'other-wet', dailyQuarterCans: 2 }),
            aWetFood({ foodId: 'stepped-wet', dailyQuarterCans, servingTime: 'both' }),
        ],
    });

describe('stepCans', () => {
    it("moves one Wet food's daily Cans by a quarter-Can, its Serving time and the other Wet foods unchanged", () => {
        expect(stepCans(eatingCans(5), { foodId: 'stepped-wet', direction: 'up' }, []).wetFoods).toEqual([
            aWetFood({ foodId: 'other-wet', dailyQuarterCans: 2 }),
            aWetFood({ foodId: 'stepped-wet', dailyQuarterCans: 6, servingTime: 'both' }),
        ]);
        expect(stepCans(eatingCans(5), { foodId: 'stepped-wet', direction: 'down' }, []).wetFoods[1]).toMatchObject({
            dailyQuarterCans: 4,
        });
    });

    it('never goes below no Can', () => {
        expect(stepCans(eatingCans(0), { foodId: 'stepped-wet', direction: 'down' }, []).wetFoods[1]).toMatchObject({
            dailyQuarterCans: 0,
        });
    });

    it('has no upper limit', () => {
        expect(stepCans(eatingCans(40), { foodId: 'stepped-wet', direction: 'up' }, []).wetFoods[1]).toMatchObject({
            dailyQuarterCans: 41,
        });
    });
});

describe('stepCans, for the Pellets', () => {
    const MORE = { foodId: 'satiety-support', direction: 'up' } as const;
    const LESS = { ...MORE, direction: 'down' } as const;
    const MORE_FOR_CAT_A = { ...MORE, foodId: 'digestive-care-loaf' } as const;

    const gramsAfter = (cat: Cat, step: CanStep) =>
        stepCans(cat, step, CATALOG).pellets.map(({ dailyGrams }) => dailyGrams);

    it('takes the calories of one quarter-Can more from the Pellets: Cat B goes from 52 g to 48 g', () => {
        expect(gramsAfter(workedCatB(), MORE)).toEqual([48]);
    });

    it('moves a pellet food at evening only as at both Meals, and serves it all in the evening: 48 g', () => {
        const cat = workedCatB({
            pellets: [aPellets({ foodId: 'appetite-control-care', dailyGrams: 52, servingTime: 'evening' })],
        });

        expect(mealsServed(stepCans(cat, MORE, CATALOG), CATALOG)).toMatchObject({
            morning: { pellets: [], wetFoods: [] },
            evening: { pellets: [{ grams: 48 }], wetFoods: [{ quarterCans: 5 }] },
        });
    });

    it('gives the calories of one quarter-Can less back to the Pellets: Cat B goes from 48 g to 52 g', () => {
        expect(
            gramsAfter(
                workedCatB({
                    pellets: [{ foodId: 'appetite-control-care', dailyGrams: 48 }],
                    wetFoods: [aWetFood({ ...CAT_B_WET_FOOD, dailyQuarterCans: 5 })],
                }),
                LESS,
            ),
        ).toEqual([52]);
    });

    it('takes from each pellet food in proportion to its own calories, each rounded on its own', () => {
        const cat = workedCatB({
            pellets: [
                { foodId: 'appetite-control-care', dailyGrams: 26 },
                { foodId: 'digestive-care', dailyGrams: 24 },
            ],
        });

        expect(gramsAfter(cat, MORE)).toEqual([24, 22]);
        // An even split of the calories, or of the grams, would give 38 g and 2 g.
        const unevenCat = workedCatB({
            pellets: [
                { foodId: 'appetite-control-care', dailyGrams: 40 },
                { foodId: 'dental-care', dailyGrams: 4 },
            ],
        });
        expect(gramsAfter(unevenCat, MORE)).toEqual([37, 4]);
    });

    it("stops the Pellets at 0 g, the Day's calories rising past that", () => {
        const cat = workedCatB({ pellets: [{ foodId: 'appetite-control-care', dailyGrams: 3 }] });
        const stepped = stepCans(cat, MORE, CATALOG);

        expect(stepped.pellets).toEqual([aPellets({ foodId: 'appetite-control-care', dailyGrams: 0 })]);
        expect([daysCaloriesServed(cat, CATALOG), daysCaloriesServed(stepped, CATALOG)]).toEqual([60, 63]);
    });

    it("keeps Pellets that are at 0 g there: Cat A's day goes from 137 to 154 kcal", () => {
        const cat = workedCatA({
            pellets: [{ foodId: 'digestive-care', dailyGrams: 0 }],
            wetFoods: [aWetFood({ ...CAT_A_WET_FOOD, dailyQuarterCans: 8 })],
        });
        const stepped = stepCans(cat, MORE_FOR_CAT_A, CATALOG);

        expect(stepped.pellets).toEqual([aPellets({ foodId: 'digestive-care', dailyGrams: 0 })]);
        expect([daysCaloriesServed(cat, CATALOG), daysCaloriesServed(stepped, CATALOG)]).toEqual([137, 154]);
    });

    it('gives Pellets at 0 g nothing back when a Can is taken away: they have no calories to take back', () => {
        expect(gramsAfter(workedCatB({ pellets: [{ foodId: 'appetite-control-care', dailyGrams: 0 }] }), LESS)).toEqual(
            [0],
        );
    });

    it("changes the Day's calories of a Cat with no Pellets: Cat A's goes from 34 to 51 kcal", () => {
        const cat = workedCatA({ pellets: [] });
        const stepped = stepCans(cat, MORE_FOR_CAT_A, CATALOG);

        expect([daysCaloriesServed(cat, CATALOG), daysCaloriesServed(stepped, CATALOG)]).toEqual([34, 51]);
    });

    it('leaves the Pellets as they are when the step changes no Can', () => {
        expect(
            gramsAfter(workedCatB({ wetFoods: [aWetFood({ ...CAT_B_WET_FOOD, dailyQuarterCans: 0 })] }), LESS),
        ).toEqual([52]);
    });

    it('steps only the Cans of a Cat whose food left the Food catalog', () => {
        const cat = workedCatB({ pellets: [{ foodId: 'gone-from-the-catalog', dailyGrams: 52 }] });

        expect(stepCans(cat, MORE, CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 52 }],
            wetFoods: [{ dailyQuarterCans: 5 }],
        });
    });

    it('steps only the Cans of a Cat whose Pellets are a food the Food catalog lists as a Wet food', () => {
        const cat = workedCatB({ pellets: [{ foodId: 'digestive-care-loaf', dailyGrams: 52 }] });

        expect(stepCans(cat, MORE, CATALOG)).toMatchObject({
            pellets: [{ dailyGrams: 52 }],
            wetFoods: [{ dailyQuarterCans: 5 }],
        });
    });

    it('moves only the Cans of a Wet food missing from the Food catalog, the Pellets staying as they are', () => {
        const cat = aCat({
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
            wetFoods: [aWetFood({ foodId: 'gone-from-the-catalog', dailyQuarterCans: 4 })],
        });

        expect(stepCans(cat, { foodId: 'gone-from-the-catalog', direction: 'up' }, CATALOG)).toMatchObject({
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
            wetFoods: [{ dailyQuarterCans: 5 }],
        });
    });
});

describe('doesCatEatWetFoodAndPellets', () => {
    it('holds for a Cat that eats a Wet food and a pellet food', () => {
        expect(doesCatEatWetFoodAndPellets(aCat({ pellets: [{}], wetFoods: [aWetFood()] }))).toBe(true);
    });

    it.each([
        ['Wet food only', aCat({ wetFoods: [aWetFood()] })],
        ['pellet foods only', aCat({ pellets: [{}, { foodId: 'other-pellets' }] })],
        ['no food', aCat()],
    ])('does not hold for a Cat that eats %s', (_case, cat) => {
        expect(doesCatEatWetFoodAndPellets(cat)).toBe(false);
    });
});
