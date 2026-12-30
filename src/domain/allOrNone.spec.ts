import { describe, expect, it } from 'vitest';
import { allOrNone } from './allOrNone';

describe('allOrNone', () => {
    it('gives the values when each one is read', () => {
        expect(allOrNone([1, 2])).toEqual([1, 2]);
    });

    it('gives none when one value is missing', () => {
        expect(allOrNone([1, undefined])).toBeUndefined();
    });

    it('gives an empty list for no value', () => {
        expect(allOrNone([])).toEqual([]);
    });
});
