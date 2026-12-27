import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { morningShareEnds } from './morningShare';

describe('morningShareEnds', () => {
    it('labels each Meal with its part of the Pellets', () => {
        expect(morningShareEnds(aCat({ morningShare: 60 }))).toEqual({ morning: '60%', evening: '40%' });
    });

    it('says none for a Meal with no Pellets and all for the Meal with every one', () => {
        expect(morningShareEnds(aCat({ morningShare: 0 }))).toEqual({ morning: 'none', evening: 'all' });
        expect(morningShareEnds(aCat({ morningShare: 100 }))).toEqual({ morning: 'all', evening: 'none' });
    });

    it('gives a percentage, not none or all, one step away from the extremes', () => {
        expect(morningShareEnds(aCat({ morningShare: 5 }))).toEqual({ morning: '5%', evening: '95%' });
        expect(morningShareEnds(aCat({ morningShare: 95 }))).toEqual({ morning: '95%', evening: '5%' });
    });
});
