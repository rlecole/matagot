import type { Cat } from './cat';

// A Measured weight is above 0 lb and has at most one decimal.
export const isMeasuredWeight = (lb: number): boolean => lb > 0 && Number(lb.toFixed(1)) === lb;

// Undefined takes the Measured weight away.
export const withMeasuredWeight = (cat: Cat, lb: number | undefined): Cat => {
    const { measuredWeightLb: replaced, ...unweighed } = cat;
    return lb === undefined ? unweighed : { ...unweighed, measuredWeightLb: lb };
};
