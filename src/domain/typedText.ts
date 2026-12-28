const DIGITS = /^\d+$/;

// Digits only: no sign, no decimal mark, no space.
export const wholeNumberIn = (text: string): number | undefined => (DIGITS.test(text) ? Number(text) : undefined);

// What the Owner types in a field that may be left empty: undefined when it is, 'refused' when the text does not
// read as a value.
export const clearableFieldIn = <Value>(
    text: string,
    read: (trimmed: string) => Value | undefined,
): Value | undefined | 'refused' => {
    const trimmed = text.trim();
    return trimmed === '' ? undefined : (read(trimmed) ?? 'refused');
};
