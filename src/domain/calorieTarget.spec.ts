import { describe, expect, it } from 'vitest';
import {
    calorieTargetIn,
    changeCalorieTarget,
    daysCaloriesAgainstTarget,
    percentOfCalorieTarget,
    withCalorieTarget,
} from './calorieTarget';
import { FoodLeftCatalog } from './foodLeftCatalog';
import { aCat } from './mocks/aCat';
import { aFood } from './mocks/aFood';
import { aRationPellets, aRationWetFood, aServedRation } from './mocks/aServedRation';

describe('calorieTargetIn', () => {
    it('reads whole kcal a day', () => {
        expect(calorieTargetIn('205')).toBe(205);
        expect(calorieTargetIn(' 222 ')).toBe(222);
        expect(calorieTargetIn('0205')).toBe(205);
    });

    it('reads an empty field as no Calorie target', () => {
        expect(calorieTargetIn('')).toBeUndefined();
        expect(calorieTargetIn('  ')).toBeUndefined();
    });

    it.each(['205.5', '205,5', 'abc', '-205', '0', '00', '1e3', '2 05', '+205'])(
        'refuses %j, which is not whole kcal above 0',
        (text) => {
            expect(calorieTargetIn(text)).toBe('refused');
        },
    );
});

describe('withCalorieTarget', () => {
    it('gives the Cat the Calorie target, in place of the one it had', () => {
        expect(withCalorieTarget(aCat({ calorieTarget: 222 }), 205)).toEqual(aCat({ calorieTarget: 205 }));
    });

    it('takes the Calorie target away when given none', () => {
        expect(withCalorieTarget(aCat({ calorieTarget: 222 }), undefined)).toStrictEqual(aCat());
    });
});

describe('changeCalorieTarget', () => {
    it('records the Calorie target typed', () => {
        expect(changeCalorieTarget(aCat(), '205')).toEqual(aCat({ calorieTarget: 205 }));
    });

    it('removes the Calorie target when the field is cleared', () => {
        expect(changeCalorieTarget(aCat({ calorieTarget: 205 }), '')).toStrictEqual(aCat());
    });

    it('leaves no Cat to change when the Calorie target typed is refused', () => {
        expect(changeCalorieTarget(aCat({ calorieTarget: 205 }), '20.5')).toBeUndefined();
    });
});

describe('percentOfCalorieTarget', () => {
    it.each([
        { daysCalories: 222, calorieTarget: 222, percent: 100 },
        { daysCalories: 222, calorieTarget: 205, percent: 108 },
        { daysCalories: 218, calorieTarget: 222, percent: 98 },
    ])(
        'gives $daysCalories kcal as $percent% of a Calorie target of $calorieTarget',
        ({ daysCalories, calorieTarget, percent }) => {
            expect(percentOfCalorieTarget(daysCalories, calorieTarget)).toBe(percent);
        },
    );

    it('gives a whole percent, a half up', () => {
        // 12.5% and 37.5%
        expect(percentOfCalorieTarget(1, 8)).toBe(13);
        expect(percentOfCalorieTarget(3, 8)).toBe(38);
    });
});

describe('daysCaloriesAgainstTarget', () => {
    // 52 g at 3302 kcal/kg and one Can of 85 g at 590 kcal/kg: Cat B's 222 kcal.
    const CAT_B_RATION = aServedRation({
        pellets: [
            aRationPellets({
                food: aFood({ calorieFigure: 3302 }),
                dailyGrams: 52,
                morningGrams: 30,
                eveningGrams: 22,
            }),
        ],
        wetFoods: [
            aRationWetFood({
                food: aFood({ kind: 'wet', calorieFigure: 590, canGrams: 85 }),
                dailyQuarterCans: 4,
                morningQuarterCans: 0,
                eveningQuarterCans: 4,
            }),
        ],
    });

    it("gives the Day's calories and their percent of the Calorie target", () => {
        expect(daysCaloriesAgainstTarget(CAT_B_RATION, 205)).toEqual({ kcal: 222, percentOfTarget: 108 });
    });

    it("gives the Day's calories alone with no Calorie target", () => {
        expect(daysCaloriesAgainstTarget(CAT_B_RATION, undefined)).toEqual({ kcal: 222 });
    });

    it.each([
        { case: 'no food', ration: { kind: 'no-food' } as const },
        { case: 'a food that has left the Food catalog', ration: new FoodLeftCatalog('Some Pellets') },
    ])('gives nothing for a Cat with $case, though it has a Calorie target', ({ ration }) => {
        expect(daysCaloriesAgainstTarget(ration, 205)).toBeUndefined();
    });
});
