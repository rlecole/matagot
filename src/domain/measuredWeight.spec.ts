import { describe, expect, it } from 'vitest';
import { changeMeasuredWeight, measuredWeightIn, withMeasuredWeight } from './measuredWeight';
import { aCat } from './mocks/aCat';

describe('measuredWeightIn', () => {
    it('reads a weight in lb with at most one decimal', () => {
        expect(measuredWeightIn('10.4')).toBe(10.4);
        expect(measuredWeightIn('12')).toBe(12);
        expect(measuredWeightIn('0.5')).toBe(0.5);
    });

    it('reads a weight whose decimal is not typed yet', () => {
        expect(measuredWeightIn('10.')).toBe(10);
    });

    it('reads a comma as the decimal mark, the same as a point', () => {
        expect(measuredWeightIn('10,4')).toBe(10.4);
        expect(measuredWeightIn('10,')).toBe(10);
    });

    it('reads an empty field as no Measured weight', () => {
        expect(measuredWeightIn('')).toBeUndefined();
    });

    it.each(['10.45', '10,45', 'abc', '10,4.5', '1,000', ',', '-3', '1e2', '.', '0', '0.0'])(
        'refuses %j, which is not a weight in lb with one decimal',
        (text) => {
            expect(measuredWeightIn(text)).toBe('refused');
        },
    );
});

describe('changeMeasuredWeight', () => {
    it('records the weight typed', () => {
        expect(changeMeasuredWeight(aCat(), '10.4')).toEqual(aCat({ measuredWeightLb: 10.4 }));
    });

    it('removes the Measured weight when the field is cleared', () => {
        expect(changeMeasuredWeight(aCat({ measuredWeightLb: 10.4 }), '')).toStrictEqual(aCat());
    });

    it('leaves no Cat to change when the weight typed is refused', () => {
        expect(changeMeasuredWeight(aCat({ measuredWeightLb: 10.4 }), '10.45')).toBeUndefined();
    });
});

describe('withMeasuredWeight', () => {
    it('gives the Cat the Measured weight, in place of the one it had', () => {
        expect(withMeasuredWeight(aCat({ measuredWeightLb: 12 }), 10.4)).toEqual(aCat({ measuredWeightLb: 10.4 }));
    });

    it('takes the Measured weight away when given none', () => {
        expect(withMeasuredWeight(aCat({ measuredWeightLb: 10.4 }), undefined)).toStrictEqual(aCat());
    });
});
