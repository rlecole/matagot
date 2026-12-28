import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food, GuideRow } from './food';

const rowAt = (food: Food, referenceWeightLb: number): GuideRow | undefined =>
    food.guide.rows.find(({ lb }) => lb === referenceWeightLb);

const figureIn = (row: GuideRow, column: string | undefined): number | undefined =>
    Object.entries(row.grams).find(([name]) => name === column)?.[1];

// The guide's grams per day at the Reference weight, in the column read for the Cat: its Activity level, or the
// column chosen for a guide not organised by activity. No interpolation and no nearest row: a missing figure
// refuses the pairing.
export const programOf = (food: Food, referenceWeightLb: number, column: string | undefined): number => {
    const row = rowAt(food, referenceWeightLb);
    if (row === undefined) {
        throw new DomainError('invalid', `${food.name} has no Program at ${referenceWeightLb} lb.`);
    }
    const figure = figureIn(row, column);
    if (figure === undefined) {
        throw new DomainError('invalid', `${food.name} has no Program in the Cat's column.`);
    }
    return figure;
};

export const hasProgram = (food: Food, referenceWeightLb: number, column: string | undefined): boolean => {
    const row = rowAt(food, referenceWeightLb);
    return row !== undefined && figureIn(row, column) !== undefined;
};

export const columnOf = (cat: Pick<Cat, 'activityLevel'>, food: Food, chosenColumn?: string): string | undefined =>
    food.guide.columns === 'activity' ? cat.activityLevel : chosenColumn;
