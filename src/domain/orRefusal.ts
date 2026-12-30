import { DomainError } from './domainError';

// Each item read, or the refusal of the first one that cannot be.
export const eachOrRefusal = <T>(
    items: readonly unknown[],
    read: (item: unknown) => T | DomainError,
): T[] | DomainError => {
    const values: T[] = [];
    for (const item of items) {
        const value = read(item);
        if (value instanceof DomainError) {
            return value;
        }
        values.push(value);
    }
    return values;
};
