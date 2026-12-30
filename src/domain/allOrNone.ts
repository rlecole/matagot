// The values when each one is read, none when one is missing.
export const allOrNone = <T>(values: readonly (T | undefined)[]): readonly T[] | undefined => {
    const read = values.filter((value) => value !== undefined);
    return read.length === values.length ? read : undefined;
};
