import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';
import { foodIn, type FoodCatalog } from './foodCatalog';
import { columnOf, programOf } from './program';

interface SuggestionCat {
    readonly referenceWeightLb: number;
    readonly measuredWeightLb?: number;
    // The column is the Cat's Activity level, or the one chosen for a guide not organised by activity.
    readonly foods: readonly { readonly id: string; readonly column: string }[];
}

// Why a Cat with a Measured weight gets no suggestion, though its weight may be within the guide. 'no-figure' is a
// guide row near the Measured weight that has no figure for a column the Cat uses.
export const NO_SUGGESTION_REASONS = ['no-food', 'no-program', 'no-column', 'no-figure'] as const;
export type NoSuggestionReason = (typeof NO_SUGGESTION_REASONS)[number];

type Unavailable = { readonly status: 'unavailable'; readonly reason: NoSuggestionReason };

export type SuggestedPortionSize =
    | { readonly status: 'suggested'; readonly percent: number }
    | { readonly status: 'beyond-guide' }
    | Unavailable
    // No Measured weight is recorded.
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

const unavailable = (reason: NoSuggestionReason): Unavailable => ({ status: 'unavailable', reason });

const whenWeighed = (
    measuredWeightLb: number | undefined,
    suggest: (lb: number) => SuggestedPortionSize,
): SuggestedPortionSize => (measuredWeightLb === undefined ? { status: 'none' } : suggest(measuredWeightLb));

const programsOf = (cat: SuggestionCat, catalog: FoodCatalog) =>
    cat.foods.map(({ id, column }) => {
        const food = foodIn(catalog, id);
        return { food, column, program: programOf(food, cat.referenceWeightLb, column) };
    });

const suggestionFrom = (programs: ReturnType<typeof programsOf>, measuredWeightLb: number): SuggestedPortionSize => {
    if (programs.length === 0) {
        return unavailable('no-food');
    }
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

export const suggestedPortionSizeForFoods = (cat: SuggestionCat, catalog: FoodCatalog): SuggestedPortionSize =>
    whenWeighed(cat.measuredWeightLb, (lb) => suggestionFrom(programsOf(cat, catalog), lb));

// Turns a refusal of the rules into the reason given, and lets any other error through.
const orUnavailable = (reason: NoSuggestionReason, read: () => SuggestedPortionSize): SuggestedPortionSize => {
    try {
        return read();
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return unavailable(reason);
        }
        throw error;
    }
};

// A Wet food in a guide not organised by Activity level needs a chosen column. Pellets cannot choose one: in such
// a guide they have no Program.
const foodsToReadOf = (cat: Cat, catalog: FoodCatalog) =>
    [
        ...cat.pellets.map(({ foodId }) => ({ foodId, chosenColumn: undefined, isWetFood: false })),
        ...cat.wetFoods.map(({ foodId, column }) => ({ foodId, chosenColumn: column, isWetFood: true })),
    ].map(({ foodId, chosenColumn, isWetFood }) => ({
        id: foodId,
        isWetFood,
        column: columnOf(cat, foodIn(catalog, foodId), chosenColumn),
    }));

// A Cat with a food that has no Program already shows an error in place of its Ration: it gets no suggestion, with
// the reason why.
export const suggestedPortionSizeOf = (cat: Cat, catalog: FoodCatalog): SuggestedPortionSize =>
    whenWeighed(cat.measuredWeightLb, (lb) =>
        orUnavailable('no-program', () => {
            const foodsToRead = foodsToReadOf(cat, catalog);
            const unchosen = foodsToRead.find(({ column }) => column === undefined);
            if (unchosen !== undefined) {
                return unavailable(unchosen.isWetFood ? 'no-column' : 'no-program');
            }
            const foods = foodsToRead.flatMap(({ id, column }) => (column === undefined ? [] : [{ id, column }]));
            const programs = programsOf({ ...cat, foods }, catalog);
            return orUnavailable('no-figure', () => suggestionFrom(programs, lb));
        }),
    );
