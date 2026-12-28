import type { Cat } from './cat';
import type { CatWithMealCans } from './catWithMealCans';
import { DomainError } from './domainError';
import { ACTIVITY_LEVELS } from './food';
import type { FormerCat } from './formerCat';
import { isCalorieTarget } from './calorieTarget';
import { isMeasuredWeight } from './measuredWeight';
import { SERVING_TIMES, servingTimeIn, type ServingTime } from './servingTime';
import { type Fields, fieldsOf, invalid, listOf, numberOf, textOf, wholeOf } from './settingsFileFields';
import { WHOLE_PERCENT } from './wholePercent';

// The version of the file's format, raised when its shape changes.
export const FILE_FORMAT = 5;
// The format with no Calorie targets.
export const FORMAT_BEFORE_TARGETS = 1;
// The format with a Portion size and Shares in place of each pellet food's daily grams.
const FORMAT_BEFORE_GRAMS = 2;
const FORMER_FORMATS = [FORMAT_BEFORE_TARGETS, FORMAT_BEFORE_GRAMS] as const;
// The format with a Reference weight for each Cat, which is not read, and each Wet food's Cans at each Meal.
const FORMAT_WITH_REFERENCE_WEIGHTS = 3;
// The format with each Wet food's Cans at each Meal, and a Morning share of the Pellets only.
const FORMAT_BEFORE_SERVING_TIMES = 4;
const FORMATS_WITH_MEAL_CANS = [FORMAT_WITH_REFERENCE_WEIGHTS, FORMAT_BEFORE_SERVING_TIMES] as const;

export interface SettingsFile {
    readonly formatVersion: typeof FILE_FORMAT;
    // In the order the Cats are shown.
    readonly cats: readonly Cat[];
}

// Read as it is, and converted when it opens: it is written in the current format at the next Save. A file of the
// format before Calorie targets holds none.
interface FormerSettingsFile {
    readonly formatVersion: (typeof FORMER_FORMATS)[number];
    readonly cats: readonly FormerCat[];
}

interface SettingsFileWithMealCans {
    readonly formatVersion: (typeof FORMATS_WITH_MEAL_CANS)[number];
    readonly cats: readonly CatWithMealCans[];
}

export type ReadSettingsFile = SettingsFile | FormerSettingsFile | SettingsFileWithMealCans;

export const isWithMealCans = (settingsFile: ReadSettingsFile): settingsFile is SettingsFileWithMealCans =>
    FORMATS_WITH_MEAL_CANS.some((format) => format === settingsFile.formatVersion);

// The Settings file as the store last read or saved it, at its Revision.
export interface SavedSettings {
    readonly settingsFile: SettingsFile;
    // None until the Settings file is first saved.
    readonly revision: string | undefined;
}

interface FoundSettings {
    readonly kind: 'found';
    readonly settingsFile: ReadSettingsFile;
    // The revision of the file the Settings were read at; a save is checked against it.
    readonly revision: string;
    readonly isOneOfSeveral: boolean;
    readonly modifiedAt: Date;
}

// What the store holds: no Settings file yet, or the one it found.
export type StoredSettings = { readonly kind: 'none' } | FoundSettings;

export const changeCat = (settingsFile: SettingsFile, catId: string, change: (cat: Cat) => Cat): SettingsFile => ({
    ...settingsFile,
    cats: settingsFile.cats.map((cat) => (cat.id === catId ? change(cat) : cat)),
});

export const addCat = (settingsFile: SettingsFile, cat: Cat): SettingsFile => ({
    ...settingsFile,
    cats: [...settingsFile.cats, cat],
});

export const removeCat = (settingsFile: SettingsFile, catId: string): SettingsFile => ({
    ...settingsFile,
    cats: settingsFile.cats.filter(({ id }) => id !== catId),
});

// A Cat's identifier never changes once given, so a new Cat takes one no Cat of the files has.
export const unusedCatId = (...settingsFiles: readonly SettingsFile[]): string => {
    const ids = new Set(settingsFiles.flatMap(({ cats }) => cats.map(({ id }) => id)));
    let number = 1;
    while (ids.has(`cat-${number}`)) {
        number += 1;
    }
    return `cat-${number}`;
};

// Reported to the Owner, never written over: the revision names the file in the store.
export class UnreadableSettingsFile extends DomainError {
    readonly revision: string;

    constructor(revision: string) {
        super('invalid', 'The settings file cannot be read');
        this.revision = revision;
    }
}

const measuredWeightOf = (value: unknown, what: string): number => {
    const lb = numberOf(value, what);
    if (!isMeasuredWeight(lb)) {
        throw invalid(`${what} is not above 0 lb with at most one decimal.`);
    }
    return lb;
};

const calorieTargetOf = (value: unknown, what: string): number => {
    const kcal = numberOf(value, what);
    if (!isCalorieTarget(kcal)) {
        throw invalid(`${what} is not a whole number in its range.`);
    }
    return kcal;
};

const activityLevelOf = (value: unknown, what: string): Cat['activityLevel'] => {
    const level = ACTIVITY_LEVELS.find((known) => known === value);
    if (level === undefined) {
        throw invalid(`${what} is not low, normal or high.`);
    }
    return level;
};

const pelletsListOf = (value: unknown, cat: string): readonly Fields[] =>
    listOf(value, `${cat}'s Pellets`).map((raw) => fieldsOf(raw, `one of ${cat}'s Pellets`));

const parsePellets = (value: unknown, cat: string): Cat['pellets'] =>
    pelletsListOf(value, cat).map((food) => ({
        foodId: textOf(food.foodId, `a food identifier of ${cat}`),
        dailyGrams: wholeOf(food.dailyGrams, `the daily grams of a pellet food of ${cat}`, 0),
    }));

const parseSharedPellets = (value: unknown, cat: string): FormerCat['pellets'] => {
    const pellets = pelletsListOf(value, cat).map((food) => ({
        foodId: textOf(food.foodId, `a food identifier of ${cat}`),
        share: wholeOf(food.share, `a Share of ${cat}`, 0),
    }));
    const total = pellets.reduce((sum, { share }) => sum + share, 0);
    if (pellets.length > 0 && total !== WHOLE_PERCENT) {
        throw invalid(`the Shares of ${cat} add up to ${total}%, not ${WHOLE_PERCENT}%.`);
    }
    return pellets;
};

const parseServingTime = (value: unknown, what: string): ServingTime => {
    const servingTime = servingTimeIn(value);
    if (servingTime === undefined) {
        throw invalid(`${what} is not ${SERVING_TIMES.join(', ')}.`);
    }
    return servingTime;
};

// Each Wet food's identifier and guide column, the same in every format, with the Cans its format holds.
const parseWetFoodsWith = <Cans extends object>(
    value: unknown,
    cat: string,
    cansOf: (wetFood: Fields, foodId: string) => Cans,
): readonly ({ readonly foodId: string; readonly column?: string } & Cans)[] =>
    listOf(value, `${cat}'s Wet foods`).map((raw) => {
        const wetFood = fieldsOf(raw, `one of ${cat}'s Wet foods`);
        const foodId = textOf(wetFood.foodId, `a food identifier of ${cat}`);
        const cans = cansOf(wetFood, foodId);
        return wetFood.column === undefined
            ? { foodId, ...cans }
            : { foodId, column: textOf(wetFood.column, `the guide column of ${foodId} for ${cat}`), ...cans };
    });

const parseWetFoods = (value: unknown, cat: string): Cat['wetFoods'] =>
    parseWetFoodsWith(value, cat, (wetFood, foodId) => ({
        dailyQuarterCans: wholeOf(wetFood.dailyQuarterCans, `the daily Cans of ${foodId} for ${cat}`, 0),
        servingTime: parseServingTime(wetFood.servingTime, `the Serving time of ${foodId} for ${cat}`),
    }));

const parseMealCans = (value: unknown, cat: string): CatWithMealCans['wetFoods'] =>
    parseWetFoodsWith(value, cat, (wetFood, foodId) => ({
        morningQuarterCans: wholeOf(wetFood.morningQuarterCans, `the morning Cans of ${foodId} for ${cat}`, 0),
        eveningQuarterCans: wholeOf(wetFood.eveningQuarterCans, `the evening Cans of ${foodId} for ${cat}`, 0),
    }));

type Format = ReadSettingsFile['formatVersion'];

// Every field but the Pellets and the Wet foods, the same in every format but the Calorie target, which format 1
// does not hold: a field of that name is not read. Only a Former Cat's Reference weight is read, by its own parser.
const parseCatFields = (fields: Fields, format: Format): Omit<Cat, 'pellets' | 'wetFoods'> => {
    const id = textOf(fields.id, 'the identifier of a Cat');
    const cat = {
        id,
        name: textOf(fields.name, `the name of ${id}`),
        activityLevel: activityLevelOf(fields.activityLevel, `the Activity level of ${id}`),
        morningShare: wholeOf(fields.morningShare, `the Morning share of ${id}`, 0, WHOLE_PERCENT),
    };
    const weighed =
        fields.measuredWeightLb === undefined
            ? cat
            : { ...cat, measuredWeightLb: measuredWeightOf(fields.measuredWeightLb, `the Measured weight of ${id}`) };
    return format === FORMAT_BEFORE_TARGETS || fields.calorieTarget === undefined
        ? weighed
        : { ...weighed, calorieTarget: calorieTargetOf(fields.calorieTarget, `the Calorie target of ${id}`) };
};

const parseCat = (raw: unknown): Cat => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFields(fields, FILE_FORMAT);
    return { ...cat, pellets: parsePellets(fields.pellets, cat.id), wetFoods: parseWetFoods(fields.wetFoods, cat.id) };
};

const parseCatWithMealCans = (raw: unknown, format: Format): CatWithMealCans => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFields(fields, format);
    return {
        ...cat,
        pellets: parsePellets(fields.pellets, cat.id),
        wetFoods: parseMealCans(fields.wetFoods, cat.id),
    };
};

const parseFormerCat = (raw: unknown, format: Format): FormerCat => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFields(fields, format);
    return {
        ...cat,
        referenceWeightLb: numberOf(fields.referenceWeightLb, `the Reference weight of ${cat.id}`),
        portionSize: wholeOf(fields.portionSize, `the Portion size of ${cat.id}`),
        pellets: parseSharedPellets(fields.pellets, cat.id),
        wetFoods: parseMealCans(fields.wetFoods, cat.id),
    };
};

const FORMATS: readonly Format[] = [...FORMER_FORMATS, ...FORMATS_WITH_MEAL_CANS, FILE_FORMAT];

const formatOf = (value: unknown): Format => {
    const format = FORMATS.find((known) => known === value);
    if (format === undefined) {
        throw invalid(`the format version is not one of ${FORMATS.join(', ')}.`);
    }
    return format;
};

const refuseRepeatedIds = (cats: readonly { readonly id: string }[]): void => {
    const ids = cats.map(({ id }) => id);
    const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
    if (repeated !== undefined) {
        throw invalid(`${repeated} is the identifier of two Cats.`);
    }
};

const parseCats = (format: Format, listed: readonly unknown[]): ReadSettingsFile => {
    switch (format) {
        case FILE_FORMAT:
            return { formatVersion: format, cats: listed.map(parseCat) };
        case FORMAT_WITH_REFERENCE_WEIGHTS:
        case FORMAT_BEFORE_SERVING_TIMES:
            return { formatVersion: format, cats: listed.map((cat) => parseCatWithMealCans(cat, format)) };
        case FORMAT_BEFORE_TARGETS:
        case FORMAT_BEFORE_GRAMS:
            return { formatVersion: format, cats: listed.map((cat) => parseFormerCat(cat, format)) };
    }
};

// The file comes from the Owner's Drive, where anything may have changed it: it is checked whole.
export const parseSettingsFile = (raw: unknown): ReadSettingsFile => {
    const fields = fieldsOf(raw, 'the file');
    const settingsFile = parseCats(formatOf(fields.formatVersion), listOf(fields.cats, 'the Cats'));
    refuseRepeatedIds(settingsFile.cats);
    return settingsFile;
};
