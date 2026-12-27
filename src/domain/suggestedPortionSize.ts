import { DomainError } from './domainError';
import type { FeedingGuide } from './food';
import type { FoodCatalog } from './foodCatalog';
import { programOf } from './program';

interface SuggestionCat {
    readonly referenceLb: number;
    readonly measuredLb?: number;
    // The column is the Cat's Activity level, or the one chosen for a guide not organised by activity.
    readonly foods: readonly { readonly id: string; readonly column: string }[];
}

type SuggestedPortionSize =
    | { readonly status: 'suggested'; readonly percent: number }
    | { readonly status: 'beyond-guide' }
    | { readonly status: 'none' };

const noProgram = (id: string): DomainError => new DomainError('invalid', `${id} has no Program for this Cat.`);

// Undefined outside the guide's rows: the page never extrapolates.
const gramsAt = (id: string, guide: FeedingGuide, column: string, lb: number): number | undefined => {
    const rows = guide.rows.toSorted((one, other) => one.lb - other.lb);
    const lower = rows.findLast((row) => row.lb <= lb);
    const upper = rows.find((row) => row.lb >= lb);
    if (lower === undefined || upper === undefined) {
        return undefined;
    }
    if (!Object.hasOwn(lower.grams, column) || !Object.hasOwn(upper.grams, column)) {
        throw new DomainError('invalid', `${id} has a row near the Measured weight with no "${column}" figure.`);
    }
    const lowerGrams = lower.grams[column];
    const upperGrams = upper.grams[column];
    if (upper.lb === lower.lb) {
        return lowerGrams;
    }
    return lowerGrams + ((upperGrams - lowerGrams) * (lb - lower.lb)) / (upper.lb - lower.lb);
};

export const suggestedPortionSize = (cat: SuggestionCat, catalog: FoodCatalog): SuggestedPortionSize => {
    const { measuredLb } = cat;
    if (measuredLb === undefined || cat.foods.length === 0) {
        return { status: 'none' };
    }
    const programs = cat.foods.map(({ id, column }) => {
        const food = catalog.find((candidate) => candidate.id === id);
        if (food === undefined) {
            throw noProgram(id);
        }
        return { id, guide: food.guide, column, program: programOf(food, cat.referenceLb, column) };
    });
    const fractionsOfProgram: number[] = [];
    for (const { id, guide, column, program } of programs) {
        const measuredGrams = gramsAt(id, guide, column, measuredLb);
        if (measuredGrams === undefined) {
            return { status: 'beyond-guide' };
        }
        fractionsOfProgram.push(measuredGrams / program);
    }
    const average = fractionsOfProgram.reduce((sum, fraction) => sum + fraction, 0) / fractionsOfProgram.length;
    return { status: 'suggested', percent: Math.round(average * 100) };
};
