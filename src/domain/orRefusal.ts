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

type FieldsRead<Fields> = { readonly [Name in keyof Fields]: Exclude<Fields[Name], DomainError> };

// An object whose fields are all read, or the refusal of the first one, in their order, that cannot be. The overload
// states what the compiler cannot follow: with no refusal among them, each field is what was read.
export function fieldsOrRefusal<const Fields extends object>(fields: Fields): FieldsRead<Fields> | DomainError;
export function fieldsOrRefusal(fields: object): object {
    return Object.values(fields).find((value) => value instanceof DomainError) ?? fields;
}
