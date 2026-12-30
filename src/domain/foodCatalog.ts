import { DomainError } from './domainError';
import { isRecord } from './isRecord';
import { ACTIVITY_LEVELS, type FeedingGuide, type Food, type GuideRow } from './food';
import { isPositiveWholeNumber } from './positiveWholeNumber';

export type FoodCatalog = readonly Food[];

const invalid = (message: string): DomainError => new DomainError('invalid', `Food catalog: ${message}`);

const eachOrRefusal = <T>(items: readonly unknown[], read: (item: unknown) => T | DomainError): T[] | DomainError => {
    const values: T[] = [];
    for (const item of items) {
        const value = read(item);
        if (value instanceof DomainError) {
            return value;
        }
        values.push(value);
    }
    return values;
};

const parseColumns = (id: string, columns: unknown): FeedingGuide['columns'] | DomainError => {
    if (columns === 'activity') {
        return columns;
    }
    if (Array.isArray(columns) && columns.every((column) => typeof column === 'string')) {
        return columns;
    }
    return invalid(`${id} has guide columns that are neither "activity" nor a list of names.`);
};

const parseRow = (id: string, columns: readonly string[], row: unknown): GuideRow | DomainError => {
    if (!isRecord(row)) {
        return invalid(`${id} has a guide row that is not an object.`);
    }
    const { lb, ...figures } = row;
    if (typeof lb !== 'number') {
        return invalid(`${id} has a guide row whose weight is not a number of lb.`);
    }
    const grams: Record<string, number> = {};
    for (const [column, figure] of Object.entries(figures)) {
        if (!columns.includes(column)) {
            return invalid(`${id} has a guide column "${column}" its guide does not give.`);
        }
        if (typeof figure !== 'number') {
            return invalid(`${id} has a "${column}" figure at ${lb} lb that is not a number of grams.`);
        }
        grams[column] = figure;
    }
    return { lb, grams };
};

const parseGuide = (id: string, guide: unknown): FeedingGuide | DomainError => {
    if (!isRecord(guide)) {
        return invalid(`${id} has a Feeding guide that is not an object.`);
    }
    const columns = parseColumns(id, guide.columns);
    if (columns instanceof DomainError) {
        return columns;
    }
    if (!Array.isArray(guide.rows)) {
        return invalid(`${id} has a Feeding guide with no list of rows.`);
    }
    const allowed: readonly string[] = columns === 'activity' ? ACTIVITY_LEVELS : columns;
    const rows = eachOrRefusal(guide.rows, (row) => parseRow(id, allowed, row));
    return rows instanceof DomainError ? rows : { columns, rows };
};

const parseFood = (food: unknown): Food | DomainError => {
    if (!isRecord(food) || typeof food.id !== 'string') {
        return invalid('a food has no identifier.');
    }
    const { id, name, kind, canGrams, calorieFigure } = food;
    if (typeof name !== 'string') {
        return invalid(`${id} has no name.`);
    }
    // The morning and evening split rounds exactly only on whole Calorie figures and Can sizes.
    if (!isPositiveWholeNumber(calorieFigure)) {
        return invalid(`${id} has no Calorie figure that is a positive whole number of kcal per kg.`);
    }
    const guide = food.guide === undefined ? undefined : parseGuide(id, food.guide);
    if (guide instanceof DomainError) {
        return guide;
    }
    const guided = guide === undefined ? {} : { guide };
    if (kind === 'pellets') {
        return { id, name, kind, calorieFigure, ...guided };
    }
    if (kind !== 'wet') {
        return invalid(`${id} has a kind that is neither "pellets" nor "wet".`);
    }
    if (!isPositiveWholeNumber(canGrams)) {
        return invalid(`${id} is a Wet food with no Can size that is a positive whole number of grams.`);
    }
    return { id, name, kind, canGrams, calorieFigure, ...guided };
};

export const parseFoodCatalog = (raw: unknown): FoodCatalog | DomainError => {
    if (!isRecord(raw) || !Array.isArray(raw.foods)) {
        return invalid('the file holds no list of foods.');
    }
    const foods = eachOrRefusal(raw.foods, parseFood);
    if (foods instanceof DomainError) {
        return foods;
    }
    const ids = foods.map(({ id }) => id);
    const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
    if (repeated !== undefined) {
        return invalid(`${repeated} is used twice.`);
    }
    return foods;
};

export const foodOrNoneIn = (catalog: FoodCatalog, foodId: string): Food | undefined =>
    catalog.find(({ id }) => id === foodId);

export const foodIn = (catalog: FoodCatalog, foodId: string): Food => {
    const food = foodOrNoneIn(catalog, foodId);
    if (food === undefined) {
        throw new DomainError('invalid', `${foodId} is not in the Food catalog.`);
    }
    return food;
};

const KIND_NAMES = { pellets: 'Pellets', wet: 'a Wet food' } as const;

const isOfKind = <Kind extends Food['kind']>(food: Food, kind: Kind): food is Extract<Food, { kind: Kind }> =>
    food.kind === kind;

export const foodOrNoneOf = <Kind extends Food['kind']>(
    catalog: FoodCatalog,
    foodId: string,
    kind: Kind,
): Extract<Food, { kind: Kind }> | undefined => {
    const food = foodOrNoneIn(catalog, foodId);
    return food !== undefined && isOfKind(food, kind) ? food : undefined;
};

export const foodOf = <Kind extends Food['kind']>(
    catalog: FoodCatalog,
    foodId: string,
    kind: Kind,
): Extract<Food, { kind: Kind }> => {
    const food = foodIn(catalog, foodId);
    if (!isOfKind(food, kind)) {
        throw new DomainError('invalid', `${food.name} is not ${KIND_NAMES[kind]} in the Food catalog.`);
    }
    return food;
};

// A food missing from the catalog has no name there, so it goes by its identifier.
export const foodNameIn = (catalog: FoodCatalog, foodId: string): string =>
    foodOrNoneIn(catalog, foodId)?.name ?? foodId;
