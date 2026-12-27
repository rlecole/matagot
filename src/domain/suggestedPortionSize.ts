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

// Why a Cat with a Measured weight gets no suggestion, though its weight may be within the guide.
export type NoSuggestionReason = 'no-food' | 'no-program' | 'no-column';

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

export const suggestedPortionSizeForFoods = (cat: SuggestionCat, catalog: FoodCatalog): SuggestedPortionSize => {
    const { measuredWeightLb } = cat;
    if (measuredWeightLb === undefined) {
        return { status: 'none' };
    }
    if (cat.foods.length === 0) {
        return { status: 'unavailable', reason: 'no-food' };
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

// A Wet food in a guide not organised by Activity level needs a chosen column. Pellets cannot choose one: in such
// a guide they have no Program.
const suggestionFoodsOf = (cat: Cat, catalog: FoodCatalog): SuggestionCat['foods'] | Unavailable => {
    const foods: { id: string; column: string }[] = [];
    for (const { foodId, column: chosenColumn, isWetFood } of [
        ...cat.pellets.map(({ foodId }) => ({ foodId, column: undefined, isWetFood: false })),
        ...cat.wetFoods.map(({ foodId, column }) => ({ foodId, column, isWetFood: true })),
    ]) {
        const column = columnOf(cat, foodIn(catalog, foodId), chosenColumn);
        if (column === undefined) {
            return { status: 'unavailable', reason: isWetFood ? 'no-column' : 'no-program' };
        }
        foods.push({ id: foodId, column });
    }
    return foods;
};

// A Cat with a food that has no Program already shows an error in place of its Ration: it gets no suggestion.
export const suggestedPortionSizeOf = (cat: Cat, catalog: FoodCatalog): SuggestedPortionSize => {
    if (cat.measuredWeightLb === undefined) {
        return { status: 'none' };
    }
    try {
        const foods = suggestionFoodsOf(cat, catalog);
        return 'status' in foods ? foods : suggestedPortionSizeForFoods({ ...cat, foods }, catalog);
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return { status: 'unavailable', reason: 'no-program' };
        }
        throw error;
    }
};
