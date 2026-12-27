import type { Cat } from './cat';

// Lb with at most one decimal; a point with no decimal yet is what the Owner types on the way to one.
const ONE_DECIMAL = /^\d+(\.\d?)?$/;

// Undefined when the field is cleared.
export type MeasuredWeightTyped = number | undefined | 'refused';

export const measuredWeightIn = (text: string): MeasuredWeightTyped => {
    const trimmed = text.trim();
    if (trimmed === '') {
        return undefined;
    }
    const lb = Number(trimmed);
    return ONE_DECIMAL.test(trimmed) && lb > 0 ? lb : 'refused';
};

// Undefined when the weight typed is refused: the Cat stays as it is.
export const changeMeasuredWeight = (cat: Cat, text: string): Cat | undefined => {
    const lb = measuredWeightIn(text);
    if (lb === 'refused') {
        return undefined;
    }
    const { measuredWeightLb: replaced, ...unweighed } = cat;
    return lb === undefined ? unweighed : { ...unweighed, measuredWeightLb: lb };
};
