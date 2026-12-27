import { DomainError } from './domainError';
import { ACTIVITY_LEVELS } from './settings';

interface GuideRow {
    readonly lb: number;
    // Grams per day, by column: an Activity level, or a name the guide gives.
    readonly grams: Readonly<Record<string, number>>;
}

interface FeedingGuide {
    readonly columns: 'activity' | readonly string[];
    readonly rows: readonly GuideRow[];
}

interface FoodBase {
    // Settings refer to a food by it, so renaming a product does not break a Cat.
    readonly id: string;
    readonly name: string;
    readonly guide: FeedingGuide;
}

type Food =
    (FoodBase & { readonly kind: 'pellets' }) | (FoodBase & { readonly kind: 'wet'; readonly canGrams: number });

type FoodCatalog = readonly Food[];

const FOOD_FIELDS = new Set(['id', 'name', 'kind', 'canGrams', 'guide']);
const ACTIVITY_COLUMNS: readonly string[] = ACTIVITY_LEVELS;

const invalid = (message: string): DomainError => new DomainError('invalid', `Food catalog: ${message}`);

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isPositive = (value: unknown): value is number => typeof value === 'number' && value > 0;

const parseColumns = (id: string, columns: unknown): FeedingGuide['columns'] => {
    if (columns === 'activity') {
        return columns;
    }
    if (Array.isArray(columns) && columns.length > 0 && columns.every((column) => typeof column === 'string')) {
        return columns;
    }
    throw invalid(`${id} has guide columns that are neither "activity" nor a list of names.`);
};

const parseRow = (id: string, allowed: readonly string[], isNamed: boolean, row: unknown): GuideRow => {
    if (!isRecord(row)) {
        throw invalid(`${id} has a guide row that is not an object.`);
    }
    const { lb, ...figures } = row;
    if (!isPositive(lb)) {
        throw invalid(`${id} has a guide row whose weight is not a positive number of lb.`);
    }
    const names = Object.keys(figures);
    const unknown = names.find((name) => !allowed.includes(name));
    if (unknown !== undefined) {
        throw invalid(`${id} has a guide column "${unknown}" its guide does not give.`);
    }
    const missing = isNamed ? allowed.find((column) => !names.includes(column)) : undefined;
    if (missing !== undefined) {
        throw invalid(`${id} gives no "${missing}" figure at ${lb} lb.`);
    }
    if (names.length === 0) {
        throw invalid(`${id} gives no figure at ${lb} lb.`);
    }
    const grams: Record<string, number> = {};
    for (const name of names) {
        const figure = figures[name];
        if (!isPositive(figure)) {
            throw invalid(`${id} has a "${name}" figure at ${lb} lb that is not a positive number of grams.`);
        }
        grams[name] = figure;
    }
    return { lb, grams };
};

const parseGuide = (id: string, guide: unknown): FeedingGuide => {
    if (!isRecord(guide)) {
        throw invalid(`${id} has no Feeding guide.`);
    }
    const columns = parseColumns(id, guide.columns);
    if (!Array.isArray(guide.rows) || guide.rows.length === 0) {
        throw invalid(`${id} has a Feeding guide with no rows.`);
    }
    const isNamed = columns !== 'activity';
    const allowed = isNamed ? columns : ACTIVITY_COLUMNS;
    const rows = guide.rows.map((row: unknown) => parseRow(id, allowed, isNamed, row));
    const weights = rows.map(({ lb }) => lb);
    const repeated = weights.find((lb, index) => weights.indexOf(lb) !== index);
    if (repeated !== undefined) {
        throw invalid(`${id} gives the ${repeated} lb row twice.`);
    }
    return { columns, rows };
};

const parseFood = (food: unknown): Food => {
    if (!isRecord(food) || typeof food.id !== 'string' || food.id === '') {
        throw invalid('a food has no identifier.');
    }
    const { id, name, kind, canGrams } = food;
    const unknown = Object.keys(food).find((field) => !FOOD_FIELDS.has(field));
    if (unknown !== undefined) {
        throw invalid(`${id} has a field "${unknown}" the catalog does not know.`);
    }
    if (typeof name !== 'string' || name === '') {
        throw invalid(`${id} has no name.`);
    }
    const guide = parseGuide(id, food.guide);
    if (kind === 'pellets') {
        if (canGrams !== undefined) {
            throw invalid(`${id} is Pellets, which have no Can size.`);
        }
        return { id, name, kind, guide };
    }
    if (kind === 'wet') {
        if (!isPositive(canGrams)) {
            throw invalid(`${id} is a Wet food with no Can size in grams.`);
        }
        return { id, name, kind, canGrams, guide };
    }
    throw invalid(`${id} has a kind that is neither "pellets" nor "wet".`);
};

// Checks the catalog file and reads it into foods. An invalid file is a DomainError of kind 'invalid'.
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
