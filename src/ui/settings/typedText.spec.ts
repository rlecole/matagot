import { describe, expect, it } from 'vitest';
import { calorieTargetIn, dailyGramsIn, measuredWeightIn, morningShareIn, percentOfTargetIn } from './typedText';

describe('measuredWeightIn', () => {
    it.each([
        { text: '10', lb: 10 },
        { text: '10.4', lb: 10.4 },
        { text: '0.5', lb: 0.5 },
        { text: ' 10.4 ', lb: 10.4 },
    ])('reads "$text" as a weight in lb with at most one decimal', ({ text, lb }) => {
        expect(measuredWeightIn(text)).toBe(lb);
    });

    it('reads a weight whose decimal is not typed yet', () => {
        expect(measuredWeightIn('10.')).toBe(10);
    });

    it('reads a comma as the decimal mark, the same as a point', () => {
        expect(measuredWeightIn('10,4')).toBe(10.4);
        expect(measuredWeightIn('10,')).toBe(10);
    });

    it('reads an empty field, or one of spaces only, as no Measured weight', () => {
        expect(measuredWeightIn('')).toBeUndefined();
        expect(measuredWeightIn('  ')).toBeUndefined();
    });

    it.each(['10.45', '10,45', 'abc', '10,4.5', '1,000', ',', '.', '-3', '1e2', '0', '0.0'])(
        'refuses %j, which is not a weight in lb with one decimal',
        (text) => {
            expect(measuredWeightIn(text)).toBe('refused');
        },
    );
});

describe('calorieTargetIn', () => {
    it.each(['205', '0205', ' 205 '])('reads %j as whole kcal a day', (text) => {
        expect(calorieTargetIn(text)).toBe(205);
    });

    it('reads an empty field, or one of spaces only, as no Calorie target', () => {
        expect(calorieTargetIn('')).toBeUndefined();
        expect(calorieTargetIn('  ')).toBeUndefined();
    });

    it.each(['1e3', '0', '00', '205.5', '205,5', 'abc', '-205', '+205', '2 05'])(
        'refuses %j, which is not whole kcal above 0',
        (text) => {
            expect(calorieTargetIn(text)).toBe('refused');
        },
    );
});

describe('dailyGramsIn', () => {
    it('reads whole grams', () => {
        expect(dailyGramsIn('52')).toBe(52);
        expect(dailyGramsIn('0')).toBe(0);
    });

    it('reads an empty field as 0 g', () => {
        expect(dailyGramsIn('')).toBe(0);
    });

    it.each(['4.5', '-1', '1e3', 'x'])('refuses %j, which is not whole grams', (text) => {
        expect(dailyGramsIn(text)).toBe('refused');
    });
});

describe('percentOfTargetIn', () => {
    it('reads a whole percent, above 100 included', () => {
        expect(percentOfTargetIn('40')).toBe(40);
        expect(percentOfTargetIn('150')).toBe(150);
    });

    it('reads an empty field as 0%', () => {
        expect(percentOfTargetIn('')).toBe(0);
    });

    it.each(['4.5', '-1', '1e3', 'x'])('refuses %j as the daily grams field does', (text) => {
        expect(percentOfTargetIn(text)).toBe('refused');
    });
});

describe('morningShareIn', () => {
    it.each([
        { value: '0', share: 0 },
        { value: '55', share: 55 },
        { value: '100', share: 100 },
    ])('reads "$value" as a whole percentage from 0 to 100 on the 5% grid', ({ value, share }) => {
        expect(morningShareIn(value)).toBe(share);
    });

    it.each(['52', '105', '5.5', '1e1', ''])(
        'refuses %j as a Morning share: off the grid, out of range or not a whole number',
        (value) => {
            expect(morningShareIn(value)).toBe('refused');
        },
    );
});
