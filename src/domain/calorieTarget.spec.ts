import { describe, expect, it } from 'vitest';
import { calorieTargetIn, changeCalorieTarget, percentOfCalorieTarget } from './calorieTarget';
import { aCat } from './mocks/aCat';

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
