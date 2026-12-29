import { describe, expect, it } from 'vitest';
import { aWetFood } from './mocks/aWetFood';
import { daysCaloriesServed } from './daysCalories';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import {
    caloriesOf,
    caloriesOfCans,
    caloriesOfEachFood,
    caloriesShownOf,
    gramsForPercentOfTarget,
} from './foodCalories';
import { percentOfCalorieTarget } from './percentOfCalorieTarget';
import { aFood } from './mocks/aFood';
import { workedCatA, workedCatB, CAT_B_WET_FOOD } from './mocks/workedCats';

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

    it("gives Cat B's two foods their calories, adding up to its Day's calories, and no percent untargeted", () => {
        const cat = workedCatB();

        // 52 g at 3302 kcal/kg: 171.704 kcal; one 85 g Can at 590 kcal/kg: 50.15 kcal.
        expect(caloriesOfEachFood(cat, SHIPPED_CATALOG)).toStrictEqual([
            { foodId: 'appetite-control-care', kcal: 172 },
            { foodId: 'satiety-support', kcal: 50 },
        ]);
        expect(daysCaloriesServed(cat, SHIPPED_CATALOG)).toBe(222);
    });

    it.each([
        {
            case: "Cat B's two foods against a target of 205",
            cat: workedCatB({ calorieTarget: 205 }),
            shown: [
                { foodId: 'appetite-control-care', kcal: 172, percentOfTarget: 84 },
                { foodId: 'satiety-support', kcal: 50, percentOfTarget: 24 },
            ],
        },
        {
            case: "Cat A's two foods against a target of 144",
            cat: workedCatA({ calorieTarget: 144 }),
            shown: [
                { foodId: 'digestive-care', kcal: 110, percentOfTarget: 76 },
                { foodId: 'digestive-care-loaf', kcal: 34, percentOfTarget: 24 },
            ],
        },
    ])('gives $case their percent of it', ({ cat, shown }) => {
        expect(caloriesOfEachFood(cat, SHIPPED_CATALOG)).toEqual(shown);
    });

    it("moves Cat B's Pellets from 84% to 76% when its Calorie target goes from 205 to 225", () => {
        const [pellets] = caloriesOfEachFood(workedCatB({ calorieTarget: 225 }), SHIPPED_CATALOG);

        expect(pellets).toEqual({ foodId: 'appetite-control-care', kcal: 172, percentOfTarget: 76 });
    });

    it("takes a food's percent from its unrounded calories", () => {
        const cat = workedCatB({
            pellets: [{ foodId: 'pellets', dailyGrams: 10 }],
            wetFoods: [],
            calorieTarget: 20,
        });

        // 10.4 kcal is 52% of 20; the 10 kcal shown would be 50%.
        expect(caloriesOfEachFood(cat, [aFood({ id: 'pellets', calorieFigure: 1040 })])).toEqual([
            { foodId: 'pellets', kcal: 10, percentOfTarget: 52 },
        ]);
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

describe('caloriesShownOf', () => {
    it("gives the food's own calories, and none for a food that has none", () => {
        const shown = [
            { foodId: 'a', kcal: 10 },
            { foodId: 'b', kcal: 20, percentOfTarget: 5 },
        ];

        expect(caloriesShownOf(shown, 'b')).toEqual({ foodId: 'b', kcal: 20, percentOfTarget: 5 });
        expect(caloriesShownOf(shown, 'c')).toBeUndefined();
    });
});

describe('gramsForPercentOfTarget', () => {
    it.each([
        { percent: 40, calorieTarget: 225, calorieFigure: 3302 },
        { percent: 68, calorieTarget: 190, calorieFigure: 3040 },
        { percent: 7, calorieTarget: 5, calorieFigure: 1000 },
    ])(
        'gives the grams whose calories are $percent% of a target of $calorieTarget at $calorieFigure kcal/kg',
        ({ percent, calorieTarget, calorieFigure }) => {
            const food = aFood({ calorieFigure });
            const grams = gramsForPercentOfTarget(percent, calorieTarget, food);

            expect(percentOfCalorieTarget(caloriesOf(grams, food), calorieTarget)).toBe(percent);
            expect(caloriesOf(grams, food)).toBeCloseTo((percent * calorieTarget) / 100);
        },
    );
});
