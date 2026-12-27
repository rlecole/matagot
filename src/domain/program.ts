import type { Cat } from './cat';
import { DomainError } from './domainError';
import type { Food } from './food';

// The guide's grams per day at the Reference weight, in the column read for the Cat: its Activity level, or the
// column chosen for a guide not organised by activity. No interpolation and no nearest row: a missing figure
// refuses the pairing.
export const programOf = (food: Food, referenceWeightLb: number, column: string | undefined): number => {
    const row = food.guide.rows.find(({ lb }) => lb === referenceWeightLb);
    if (row === undefined) {
        throw new DomainError('invalid', `${food.name} has no Program at ${referenceWeightLb} lb.`);
    }
    const figure = Object.entries(row.grams).find(([name]) => name === column);
    if (figure === undefined) {
        throw new DomainError('invalid', `${food.name} has no Program in the Cat's column.`);
    }
    return figure[1];
};

export const columnOf = (cat: Cat, food: Food, chosenColumn?: string): string | undefined =>
    food.guide.columns === 'activity' ? cat.activityLevel : chosenColumn;
