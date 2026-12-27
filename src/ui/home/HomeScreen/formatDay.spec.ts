import { describe, expect, it } from 'vitest';
import { formatDay } from './formatDay';

describe('formatDay', () => {
    it('gives the weekday, the month and the day of the month', () => {
        expect(formatDay(new Date(2026, 0, 5))).toBe('Monday, January 5');
    });
});
