import { describe, expect, it } from 'vitest';
import { canAmount } from './canAmount';

describe('canAmount', () => {
    it('reads quarter-Cans below one Can as a fraction of a Can', () => {
        expect([1, 2, 3].map(canAmount)).toEqual([
            { count: '¼', unit: 'can' },
            { count: '½', unit: 'can' },
            { count: '¾', unit: 'can' },
        ]);
    });

    it('reads whole Cans as a number', () => {
        expect([0, 4, 8].map(canAmount)).toEqual([
            { count: '0', unit: 'cans' },
            { count: '1', unit: 'can' },
            { count: '2', unit: 'cans' },
        ]);
    });

    it('reads more than one Can as whole Cans and a fraction', () => {
        expect([5, 6, 11].map(canAmount)).toEqual([
            { count: '1 ¼', unit: 'cans' },
            { count: '1 ½', unit: 'cans' },
            { count: '2 ¾', unit: 'cans' },
        ]);
    });
});
