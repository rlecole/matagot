import { describe, expect, it } from 'vitest';
import { sum } from './sum';

describe('sum', () => {
    it('adds up the values', () => {
        expect(sum([30, 20, 2])).toBe(52);
    });

    it('gives 0 for no value', () => {
        expect(sum([])).toBe(0);
    });
});
