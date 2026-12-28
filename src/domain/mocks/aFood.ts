import type { Food } from '../food';

export const aFood = (fields: Partial<Food> = {}): Food => {
    const base = {
        id: 'a-food',
        name: 'A food',
        calorieFigure: 1000,
        guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 50, normal: 62 } }] },
    } as const;
    return fields.kind === 'wet'
        ? { ...base, canGrams: 85, ...fields, kind: 'wet' }
        : { ...base, ...fields, kind: 'pellets' };
};
