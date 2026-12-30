import { describe, expect, it } from 'vitest';
import { canAmount } from './canAmount';

describe('canAmount', () => {
    it('reads zero quarter-Cans as no Can', () => {
        expect(canAmount(0)).toEqual({ count: 'no', unit: 'can' });
    });

    it('reads quarter-Cans below one Can as a fraction of a Can, as in half a Can', () => {
        expect([1, 2, 3].map(canAmount)).toEqual([
            { count: 'a quarter of', unit: 'a can' },
            { count: 'half', unit: 'a can' },
            { count: 'three quarters of', unit: 'a can' },
        ]);
    });

    it('reads whole Cans in words up to ten', () => {
        expect([4, 8, 12, 16, 20, 24, 28, 32, 36, 40].map(canAmount)).toEqual([
            { count: 'one', unit: 'can' },
            ...['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].map((count) => ({
                count,
                unit: 'cans',
            })),
        ]);
    });

    it('reads whole Cans past ten as a number', () => {
        expect(canAmount(44)).toEqual({ count: '11', unit: 'cans' });
    });

    it('reads more than one Can as whole Cans and a fraction, in words', () => {
        expect([5, 6, 11].map(canAmount)).toEqual([
            { count: 'one and a quarter', unit: 'cans' },
            { count: 'one and a half', unit: 'cans' },
            { count: 'two and three quarters', unit: 'cans' },
        ]);
    });
});
