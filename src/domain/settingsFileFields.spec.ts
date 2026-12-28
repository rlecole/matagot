import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { fieldsOf, invalid, listOf, numberOf, textOf, wholeOf } from './settingsFileFields';

const expectRefused = (read: () => unknown, what: RegExp): void => {
    expect(read).toThrow(DomainError);
    expect(read).toThrow(what);
};

describe('invalid', () => {
    it('refuses as invalid, saying the Settings file is the problem', () => {
        expect(invalid('the Cats are not a list.')).toMatchObject({
            kind: 'invalid',
            message: 'Settings file: the Cats are not a list.',
        });
    });
});

describe('fieldsOf', () => {
    it('refuses what is not an object, naming it', () => {
        expectRefused(() => fieldsOf('Cat A', 'a Cat'), /a Cat is not an object/);
    });
});

describe('listOf', () => {
    it('refuses what is not a list, naming it', () => {
        expectRefused(() => listOf({}, 'the Cats'), /the Cats is not a list/);
    });
});

describe('textOf', () => {
    it('refuses what is not text, naming it', () => {
        expectRefused(() => textOf(7, 'the name'), /the name is not text/);
    });
});

describe('numberOf', () => {
    it('refuses what is not a number, naming it', () => {
        expectRefused(() => numberOf('10.4', 'the Measured weight'), /the Measured weight is not a number/);
    });
});

describe('wholeOf', () => {
    it.each([
        ['a number that is not whole', 2.5],
        ['a number below its range', 0],
        ['a number above its range', 4],
    ])('refuses %s, naming it', (_case, value) => {
        expectRefused(() => wholeOf(value, 'the figure', 1, 3), /the figure is not a whole number in its range/);
    });
});
