import type { Cat } from './cat';
import type { StepDirection } from './stepDirection';

// A Cat fed 0% of its Programs would have no Ration at all.
const LOWEST = 1;

export const stepPortionSize = (cat: Cat, direction: StepDirection): Cat => ({
    ...cat,
    portionSize: Math.max(LOWEST, cat.portionSize + (direction === 'up' ? 1 : -1)),
});
