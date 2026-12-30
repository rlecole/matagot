import type { Food, GuideRow } from './food';

export interface GuideGrams {
    readonly grams: number;
    // Read on the line through the guide's two nearest rows, extended beyond them.
    readonly isEstimate: boolean;
}

const gramsIn = (row: GuideRow, column: string): number | undefined =>
    Object.hasOwn(row.grams, column) ? row.grams[column] : undefined;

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
// the two rows around it. Undefined for a food with no Feeding guide, for a guide of one row away from that row, as no
// line goes through it, and when a row it reads lacks the column.
export const guideGramsAt = (food: Food, column: string, lb: number): GuideGrams | undefined => {
    if (food.guide === undefined) {
        return undefined;
    }
    const onRow = food.guide.rows.find((row) => row.lb === lb);
    if (onRow !== undefined) {
        const grams = gramsIn(onRow, column);
        return grams === undefined ? undefined : { grams, isEstimate: false };
    }
    const around = rowsAround(food.guide.rows, lb);
    if (around === undefined) {
        return undefined;
    }
    const [lower, upper] = around;
    const lowerGrams = gramsIn(lower, column);
    const upperGrams = gramsIn(upper, column);
    if (lowerGrams === undefined || upperGrams === undefined) {
        return undefined;
    }
    return {
        grams: lowerGrams + ((upperGrams - lowerGrams) * (lb - lower.lb)) / (upper.lb - lower.lb),
        isEstimate: lb < lower.lb || lb > upper.lb,
    };
};
