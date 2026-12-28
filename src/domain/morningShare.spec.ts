import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { morningShareEnds, morningShareOf } from './morningShare';

describe('morningShareEnds', () => {
    it("labels each Meal with its part of the Day's calories", () => {
        expect(morningShareEnds(aCat({ morningShare: 60 }))).toEqual({ morning: '60%', evening: '40%' });
    });

    it('says none for a Meal given no part of the day and all for the Meal given all of it', () => {
        expect(morningShareEnds(aCat({ morningShare: 0 }))).toEqual({ morning: 'none', evening: 'all' });
        expect(morningShareEnds(aCat({ morningShare: 100 }))).toEqual({ morning: 'all', evening: 'none' });
    });

    it('gives a percentage, not none or all, one step away from the extremes', () => {
        expect(morningShareEnds(aCat({ morningShare: 5 }))).toEqual({ morning: '5%', evening: '95%' });
        expect(morningShareEnds(aCat({ morningShare: 95 }))).toEqual({ morning: '95%', evening: '5%' });
    });
});

describe('morningShareOf', () => {
    it('reads a whole percentage from 0 to 100 on the 5% grid', () => {
        expect(['0', '25', '100'].map(morningShareOf)).toEqual([0, 25, 100]);
    });

    it('refuses a value off the grid, out of range or not a whole number', () => {
        for (const value of ['', 'abc', '33', '-5', '105', '2.5', '1e1']) {
            expect(morningShareOf(value)).toBeUndefined();
        }
    });
});
