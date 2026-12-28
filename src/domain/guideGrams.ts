import { DomainError } from './domainError';
import type { Cat } from './cat';
import type { Food, GuideRow } from './food';

export interface GuideGrams {
    readonly grams: number;
    // Read on the line through the guide's two nearest rows, extended beyond them.
    readonly isEstimate: boolean;
}

// The column a guide is read in: the Cat's Activity level, or the one chosen for a guide not organised by activity.
export const columnOf = (cat: Pick<Cat, 'activityLevel'>, food: Food, chosenColumn?: string): string | undefined =>
    food.guide?.columns === 'activity' ? cat.activityLevel : chosenColumn;

const gramsIn = ({ name }: Food, row: GuideRow, column: string): number => {
    if (!Object.hasOwn(row.grams, column)) {
        throw new DomainError('invalid', `${name} has a row near the Measured weight with no "${column}" figure.`);
    }
    return row.grams[column];
};

// The two rows the line goes through: those around the Measured weight, or the two nearest ones beyond the guide.
const rowsAround = (rows: readonly GuideRow[], lb: number): readonly [GuideRow, GuideRow] | undefined => {
    const sorted = rows.toSorted((one, other) => one.lb - other.lb);
    const above = sorted.findIndex((row) => row.lb >= lb);
    const upperIndex = above === -1 ? sorted.length - 1 : Math.max(above, 1);
    const lower = sorted[upperIndex - 1];
    const upper = sorted[upperIndex];
    return lower === undefined || upper === undefined ? undefined : [lower, upper];
};

// The grams per day a food's Feeding guide gives at a Measured weight, in one column, on the straight line between
// the two rows around it. Undefined for a food with no Feeding guide, and for a guide of one row away from that row:
// no line goes through it.
export const guideGramsAt = (food: Food, column: string, lb: number): GuideGrams | undefined => {
    if (food.guide === undefined) {
        return undefined;
    }
    const onRow = food.guide.rows.find((row) => row.lb === lb);
    if (onRow !== undefined) {
        return { grams: gramsIn(food, onRow, column), isEstimate: false };
    }
    const around = rowsAround(food.guide.rows, lb);
    if (around === undefined) {
        return undefined;
    }
    const [lower, upper] = around;
    const lowerGrams = gramsIn(food, lower, column);
    const upperGrams = gramsIn(food, upper, column);
    return {
        grams: lowerGrams + ((upperGrams - lowerGrams) * (lb - lower.lb)) / (upper.lb - lower.lb),
        isEstimate: lb < lower.lb || lb > upper.lb,
    };
};
