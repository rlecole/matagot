import { DomainError } from './domainError';
import { isRecord } from './isRecord';

// The values of a Settings file as JSON gives them, each checked for the type its field holds.
export type Fields = Record<string, unknown>;

export const invalid = (message: string): DomainError => new DomainError('invalid', `Settings file: ${message}`);

export const fieldsOf = (value: unknown, what: string): Fields => {
    if (!isRecord(value)) {
        throw invalid(`${what} is not an object.`);
    }
    return value;
};

export const listOf = (value: unknown, what: string): readonly unknown[] => {
    if (!Array.isArray(value)) {
        throw invalid(`${what} is not a list.`);
    }
    return value;
};

export const textOf = (value: unknown, what: string): string => {
    if (typeof value !== 'string') {
        throw invalid(`${what} is not text.`);
    }
    return value;
};

export const numberOf = (value: unknown, what: string): number => {
    if (typeof value !== 'number') {
        throw invalid(`${what} is not a number.`);
    }
    return value;
};

export const wholeOf = (value: unknown, what: string, least = -Infinity, most = Infinity): number => {
    const whole = numberOf(value, what);
    if (!Number.isInteger(whole) || whole < least || whole > most) {
        throw invalid(`${what} is not a whole number in its range.`);
    }
    return whole;
};
