import { DomainError } from './domainError';
import { isRecord } from './isRecord';
import { ACTIVITY_LEVELS, type FeedingGuide, type Food, type GuideRow } from './food';

export type FoodCatalog = readonly Food[];

const invalid = (message: string): DomainError => new DomainError('invalid', `Food catalog: ${message}`);

// The morning and evening split rounds exactly only on whole Calorie figures and Can sizes.
const isPositiveWholeNumber = (figure: unknown): figure is number =>
    typeof figure === 'number' && Number.isInteger(figure) && figure > 0;

const parseColumns = (id: string, columns: unknown): FeedingGuide['columns'] => {
    if (columns === 'activity') {
        return columns;
    }
    if (Array.isArray(columns) && columns.every((column) => typeof column === 'string')) {
        return columns;
    }
    throw invalid(`${id} has guide columns that are neither "activity" nor a list of names.`);
};

const parseRow = (id: string, columns: readonly string[], row: unknown): GuideRow => {
    if (!isRecord(row)) {
        throw invalid(`${id} has a guide row that is not an object.`);
    }
    const { lb, ...figures } = row;
    if (typeof lb !== 'number') {
        throw invalid(`${id} has a guide row whose weight is not a number of lb.`);
    }
    const grams: Record<string, number> = {};
    for (const [column, figure] of Object.entries(figures)) {
        if (!columns.includes(column)) {
            throw invalid(`${id} has a guide column "${column}" its guide does not give.`);
        }
        if (typeof figure !== 'number') {
            throw invalid(`${id} has a "${column}" figure at ${lb} lb that is not a number of grams.`);
        }
        grams[column] = figure;
    }
    return { lb, grams };
};

const parseGuide = (id: string, guide: unknown): FeedingGuide => {
    if (!isRecord(guide)) {
        throw invalid(`${id} has a Feeding guide that is not an object.`);
    }
    const columns = parseColumns(id, guide.columns);
    if (!Array.isArray(guide.rows)) {
        throw invalid(`${id} has a Feeding guide with no list of rows.`);
    }
    const allowed: readonly string[] = columns === 'activity' ? ACTIVITY_LEVELS : columns;
    return { columns, rows: guide.rows.map((row: unknown) => parseRow(id, allowed, row)) };
};

const parseFood = (food: unknown): Food => {
    if (!isRecord(food) || typeof food.id !== 'string') {
        throw invalid('a food has no identifier.');
    }
    const { id, name, kind, canGrams, calorieFigure } = food;
    if (typeof name !== 'string') {
        throw invalid(`${id} has no name.`);
    }
    if (!isPositiveWholeNumber(calorieFigure)) {
        throw invalid(`${id} has no Calorie figure that is a positive whole number of kcal per kg.`);
    }
    const guided = food.guide === undefined ? {} : { guide: parseGuide(id, food.guide) };
    if (kind === 'pellets') {
        return { id, name, kind, calorieFigure, ...guided };
    }
    if (kind !== 'wet') {
        throw invalid(`${id} has a kind that is neither "pellets" nor "wet".`);
    }
    if (!isPositiveWholeNumber(canGrams)) {
        throw invalid(`${id} is a Wet food with no Can size that is a positive whole number of grams.`);
    }
    return { id, name, kind, canGrams, calorieFigure, ...guided };
};

export const parseFoodCatalog = (raw: unknown): FoodCatalog => {
    if (!isRecord(raw) || !Array.isArray(raw.foods)) {
        throw invalid('the file holds no list of foods.');
    }
    const foods = raw.foods.map(parseFood);
    const ids = foods.map(({ id }) => id);
    const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
    if (repeated !== undefined) {
        throw invalid(`${repeated} is used twice.`);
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
