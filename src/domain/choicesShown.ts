import type { Cat } from './cat';
import { ACTIVITY_LEVELS } from './food';
import { DomainError } from './domainError';

// A Cat whose food left the Food catalog is offered nothing new: its card already shows the error.
export const offeredOrNone = <T>(choices: () => readonly T[]): readonly T[] => {
    try {
        return choices();
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return [];
        }
        throw error;
    }
};

// The value the Cat has is listed even when it no longer fits, so a list always shows what is set.
export const withCurrent = <T>(offered: readonly T[], current: T, order: (one: T, other: T) => number): readonly T[] =>
    offered.includes(current) ? offered : [...offered, current].toSorted(order);

export const byActivityLevel = (one: Cat['activityLevel'], other: Cat['activityLevel']): number =>
    ACTIVITY_LEVELS.indexOf(one) - ACTIVITY_LEVELS.indexOf(other);

export const activityLevelOf = (value: string): Cat['activityLevel'] | undefined =>
    ACTIVITY_LEVELS.find((level) => level === value);
