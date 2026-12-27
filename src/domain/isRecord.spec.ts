import { describe, expect, it } from 'vitest';
import { isRecord } from './isRecord';

describe('isRecord', () => {
    it('accepts a plain object', () => {
        expect(isRecord({ id: 'food-1' })).toBe(true);
    });

    it.each([null, undefined, ['food-1'], 'food-1', 1])('refuses %o', (value) => {
        expect(isRecord(value)).toBe(false);
    });
});
