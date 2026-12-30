// An empty list counts as all read: it gives an empty list, not undefined.
export const allOrNone = <T>(values: readonly (T | undefined)[]): readonly T[] | undefined => {
    const read = values.filter((value) => value !== undefined);
    return read.length === values.length ? read : undefined;
};
