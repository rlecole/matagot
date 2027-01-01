import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { withMeasuredWeight } from './measuredWeight';

describe('withMeasuredWeight', () => {
    it('gives the Cat the Measured weight, in place of the one it had', () => {
        expect(withMeasuredWeight(aCat({ measuredWeightLb: 12 }), 10.4)).toEqual(aCat({ measuredWeightLb: 10.4 }));
    });

    it('takes the Measured weight away when given none', () => {
        expect(withMeasuredWeight(aCat({ measuredWeightLb: 10.4 }), undefined)).toStrictEqual(aCat());
    });
});
