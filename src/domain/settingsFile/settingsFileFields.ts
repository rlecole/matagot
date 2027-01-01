import { DomainError } from '@/domain/domainError';
import { isRecord } from '@/domain/isRecord';

// The values of a Settings file as JSON gives them, each checked for the type its field holds.
export type Fields = Record<string, unknown>;

export const invalid = (message: string): DomainError => new DomainError('invalid', `Settings file: ${message}`);

// The refusal of a file whose text cannot be parsed: a store finds it before there is a value to check.
export const notJson = (): DomainError => invalid('the file is not JSON.');

export const fieldsOf = (value: unknown, what: string): Fields | DomainError => {
    if (!isRecord(value)) {
        return invalid(`${what} is not an object.`);
    }
    return value;
};

export const listOf = (value: unknown, what: string): readonly unknown[] | DomainError => {
    if (!Array.isArray(value)) {
        return invalid(`${what} is not a list.`);
    }
    const items: readonly unknown[] = value;
    return items;
};

export const textOf = (value: unknown, what: string): string | DomainError => {
    if (typeof value !== 'string') {
        return invalid(`${what} is not text.`);
    }
    return value;
};

export const numberOf = (value: unknown, what: string): number | DomainError => {
    if (typeof value !== 'number') {
        return invalid(`${what} is not a number.`);
    }
    return value;
};

export const wholeOf = (value: unknown, what: string, least = -Infinity, most = Infinity): number | DomainError => {
    const whole = numberOf(value, what);
    if (whole instanceof DomainError) {
        return whole;
    }
    if (!Number.isInteger(whole) || whole < least || whole > most) {
        return invalid(`${what} is not a whole number in its range.`);
    }
    return whole;
};
