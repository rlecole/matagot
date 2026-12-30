import type { Cat } from './cat';
import { clearableFieldIn } from './typedText';

// A Measured weight is above 0 lb and has at most one decimal.
export const isMeasuredWeight = (lb: number): boolean => lb > 0 && Number(lb.toFixed(1)) === lb;

// Lb with at most one decimal; a decimal mark with no decimal yet is what the Owner types on the way to one. The
// mark is a point or a comma, as a phone keypad may offer only the comma.
const ONE_DECIMAL = /^\d+([.,]\d?)?$/;

// Undefined when the field is cleared.
export type MeasuredWeightTyped = number | undefined | 'refused';

export const measuredWeightIn = (text: string): MeasuredWeightTyped =>
    clearableFieldIn(text, (trimmed) => {
        const lb = Number(trimmed.replace(',', '.'));
        return ONE_DECIMAL.test(trimmed) && isMeasuredWeight(lb) ? lb : undefined;
    });

// Undefined takes the Measured weight away.
export const withMeasuredWeight = (cat: Cat, lb: number | undefined): Cat => {
    const { measuredWeightLb: replaced, ...unweighed } = cat;
    return lb === undefined ? unweighed : { ...unweighed, measuredWeightLb: lb };
};

// Undefined when the weight typed is refused: the Cat stays as it is.
export const changeMeasuredWeight = (cat: Cat, text: string): Cat | undefined => {
    const lb = measuredWeightIn(text);
    return lb === 'refused' ? undefined : withMeasuredWeight(cat, lb);
};
