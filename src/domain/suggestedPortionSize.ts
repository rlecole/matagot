import { DomainError } from './domainError';
import type { Food } from './food';
import { foodIn, type FoodCatalog } from './foodCatalog';
import { programOf } from './program';

interface SuggestionCat {
    readonly referenceWeightLb: number;
    readonly measuredWeightLb?: number;
    // The column is the Cat's Activity level, or the one chosen for a guide not organised by activity.
    readonly foods: readonly { readonly id: string; readonly column: string }[];
}

type SuggestedPortionSize =
    | { readonly status: 'suggested'; readonly percent: number }
    | { readonly status: 'beyond-guide' }
    | { readonly status: 'none' };

// Undefined outside the guide's rows: the page never extrapolates.
const gramsAt = ({ name, guide }: Food, column: string, lb: number): number | undefined => {
    const rows = guide.rows.toSorted((one, other) => one.lb - other.lb);
    const lower = rows.findLast((row) => row.lb <= lb);
    const upper = rows.find((row) => row.lb >= lb);
    if (lower === undefined || upper === undefined) {
        return undefined;
    }
    if (!Object.hasOwn(lower.grams, column) || !Object.hasOwn(upper.grams, column)) {
        throw new DomainError('invalid', `${name} has a row near the Measured weight with no "${column}" figure.`);
    }
    const lowerGrams = lower.grams[column];
    const upperGrams = upper.grams[column];
    if (upper.lb === lower.lb) {
        return lowerGrams;
    }
    return lowerGrams + ((upperGrams - lowerGrams) * (lb - lower.lb)) / (upper.lb - lower.lb);
};

export const suggestedPortionSize = (cat: SuggestionCat, catalog: FoodCatalog): SuggestedPortionSize => {
    const { measuredWeightLb } = cat;
    if (measuredWeightLb === undefined || cat.foods.length === 0) {
        return { status: 'none' };
    }
    const programs = cat.foods.map(({ id, column }) => {
        const food = foodIn(catalog, id);
        return { food, column, program: programOf(food, cat.referenceWeightLb, column) };
    });
    const fractionsOfProgram: number[] = [];
    for (const { food, column, program } of programs) {
        const measuredGrams = gramsAt(food, column, measuredWeightLb);
        if (measuredGrams === undefined) {
            return { status: 'beyond-guide' };
        }
        fractionsOfProgram.push(measuredGrams / program);
    }
    const average = fractionsOfProgram.reduce((sum, fraction) => sum + fraction, 0) / fractionsOfProgram.length;
    return { status: 'suggested', percent: Math.round(average * 100) };
};
