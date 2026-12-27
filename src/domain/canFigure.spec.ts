import { describe, expect, it } from 'vitest';
import { canFigure } from './canFigure';

describe('canFigure', () => {
    it('writes no Can as 0', () => {
        expect(canFigure(0)).toBe('0');
    });

    it('writes quarter-Cans below one Can as a fraction', () => {
        expect([1, 2, 3].map(canFigure)).toEqual(['¼', '½', '¾']);
    });

    it('writes whole Cans as a number, then the fraction left over', () => {
        expect([4, 5, 10, 47].map(canFigure)).toEqual(['1', '1¼', '2½', '11¾']);
    });
});
