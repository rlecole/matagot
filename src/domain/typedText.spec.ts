import { describe, expect, it } from 'vitest';
import { clearableFieldIn, wholeNumberIn } from './typedText';

describe('wholeNumberIn', () => {
    it('reads digits as a whole number, a leading 0 included', () => {
        expect(wholeNumberIn('205')).toBe(205);
        expect(wholeNumberIn('0205')).toBe(205);
    });

    it.each(['205.5', '205,5', 'abc', '-205', '1e3', '2 05', '+205', ''])(
        'reads %j as no whole number, as it is not digits only',
        (text) => {
            expect(wholeNumberIn(text)).toBeUndefined();
        },
    );
});

describe('clearableFieldIn', () => {
    it('reads the text typed with no space around it', () => {
        expect(clearableFieldIn(' 222 ', wholeNumberIn)).toBe(222);
    });

    it('reads an empty field, or one of spaces only, as no value', () => {
        expect(clearableFieldIn('', wholeNumberIn)).toBeUndefined();
        expect(clearableFieldIn('  ', wholeNumberIn)).toBeUndefined();
    });

    it('refuses a text that does not read as a value', () => {
        expect(clearableFieldIn('abc', wholeNumberIn)).toBe('refused');
    });
});
