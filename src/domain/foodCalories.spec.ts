import { describe, expect, it } from 'vitest';
import { aWetFood } from './mocks/aWetFood';
import { daysCaloriesServed } from './daysCalories';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { caloriesOf, caloriesOfCans, caloriesOfEachFood } from './foodCalories';
import { aFood } from './mocks/aFood';
import { workedCatB, CAT_B_WET_FOOD } from './mocks/workedCats';

describe('caloriesOf', () => {
    it("gives a food's daily grams times its Calorie figure per kg, unrounded", () => {
        expect(caloriesOf(30, aFood({ calorieFigure: 3659 }))).toBeCloseTo(109.77);
        expect(caloriesOf(20, aFood({ calorieFigure: 3302 }))).toBeCloseTo(66.04);
    });
});

describe('caloriesOfCans', () => {
    it("counts a Wet food's grams as its quarter-Cans times its Can size over four", () => {
        // 3 x 25 g x 0.8 kcal/g
        expect(caloriesOfCans(3, aFood({ kind: 'wet', calorieFigure: 800, canGrams: 100 }))).toBe(60);
    });
});

describe('caloriesOfEachFood', () => {
    const SHIPPED_CATALOG = parseFoodCatalog(shippedCatalog);

    it("gives Cat B's two foods their calories for the day, adding up to its Day's calories", () => {
        const cat = workedCatB();

        // 52 g at 3302 kcal/kg: 171.704 kcal; one 85 g Can at 590 kcal/kg: 50.15 kcal.
        expect(caloriesOfEachFood(cat, SHIPPED_CATALOG)).toEqual([
            { foodId: 'appetite-control-care', kcal: 172 },
            { foodId: 'satiety-support', kcal: 50 },
        ]);
        expect(daysCaloriesServed(cat, SHIPPED_CATALOG)).toBe(222);
    });

    it.each([
        { case: 'is no longer in the Food catalog', foodId: 'gone' },
        { case: 'the Food catalog holds as Pellets', foodId: 'appetite-control-care' },
    ])('gives no figure for a Wet food that $case, and still gives the other foods theirs', ({ foodId }) => {
        const cat = workedCatB({ wetFoods: [aWetFood({ ...CAT_B_WET_FOOD, foodId })] });

        expect(caloriesOfEachFood(cat, SHIPPED_CATALOG)).toEqual([{ foodId: 'appetite-control-care', kcal: 172 }]);
    });

    it('gives no figure for a pellet food that the Food catalog holds as a Wet food', () => {
        const cat = workedCatB({ pellets: [{ foodId: 'satiety-support', dailyGrams: 52 }], wetFoods: [] });

        expect(caloriesOfEachFood(cat, SHIPPED_CATALOG)).toEqual([]);
    });

    it('gives 0 kcal to a pellet food at 0 g and to a Wet food at no Can', () => {
        const cat = workedCatB({
            pellets: [{ foodId: 'appetite-control-care', dailyGrams: 0 }],
            wetFoods: [aWetFood({ ...CAT_B_WET_FOOD, dailyQuarterCans: 0 })],
        });

        expect(caloriesOfEachFood(cat, SHIPPED_CATALOG)).toEqual([
            { foodId: 'appetite-control-care', kcal: 0 },
            { foodId: 'satiety-support', kcal: 0 },
        ]);
    });

    it('gives whole kcal, a half up', () => {
        const catalog = [aFood({ id: 'half', calorieFigure: 1050 }), aFood({ id: 'under', calorieFigure: 1049 })];
        const cat = workedCatB({
            pellets: [
                { foodId: 'half', dailyGrams: 10 },
                { foodId: 'under', dailyGrams: 10 },
            ],
            wetFoods: [],
        });

        // 10.5 kcal and 10.49 kcal.
        expect(caloriesOfEachFood(cat, catalog).map(({ kcal }) => kcal)).toEqual([11, 10]);
    });
});
