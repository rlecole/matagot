import type { Cat } from './cat';
import { daysCaloriesOf } from './daysCalories';
import { DomainError } from './domainError';
import { ACTIVITY_LEVELS } from './food';
import type { FoodCatalog } from './foodCatalog';
import { isRecord } from './isRecord';
import { isMeasuredWeight } from './measuredWeight';
import { totalOf } from './shares';
import { WHOLE_PERCENT } from './wholePercent';

// The version of the file's format, raised when its shape changes.
const FILE_FORMAT = 2;
// The format before Cats had a Calorie target.
const FORMAT_BEFORE_TARGETS = 1;

export interface SettingsFile {
    readonly formatVersion: typeof FILE_FORMAT;
    // In the order the Cats are shown.
    readonly cats: readonly Cat[];
}

// Read as it is, and given its Calorie targets when it opens: it is written in the current format at the next Save.
interface SettingsFileBeforeTargets {
    readonly formatVersion: typeof FORMAT_BEFORE_TARGETS;
    readonly cats: readonly Omit<Cat, 'calorieTarget'>[];
}

export type ReadSettingsFile = SettingsFile | SettingsFileBeforeTargets;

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

// Each Cat opens at 100% of its Calorie target; one served nothing opens with none.
const withCalorieTargets = (settingsFile: ReadSettingsFile, catalog: FoodCatalog): SettingsFile => {
    if (settingsFile.formatVersion === FILE_FORMAT) {
        return settingsFile;
    }
    const cats = settingsFile.cats.map((cat) => {
        const calorieTarget = daysCaloriesOf(cat, catalog);
        return calorieTarget === undefined ? cat : { ...cat, calorieTarget };
    });
    return { formatVersion: FILE_FORMAT, cats };
};

// With no Settings file yet, the Owner starts from an empty one, created at the first save.
export const savedSettingsOf = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings =>
    stored.kind === 'found'
        ? { settingsFile: withCalorieTargets(stored.settingsFile, catalog), revision: stored.revision }
        : { settingsFile: { formatVersion: FILE_FORMAT, cats: [] }, revision: undefined };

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

type Fields = Record<string, unknown>;

const invalid = (message: string): DomainError => new DomainError('invalid', `Settings file: ${message}`);

const fieldsOf = (value: unknown, what: string): Fields => {
    if (!isRecord(value)) {
        throw invalid(`${what} is not an object.`);
    }
    return value;
};

const listOf = (value: unknown, what: string): readonly unknown[] => {
    if (!Array.isArray(value)) {
        throw invalid(`${what} is not a list.`);
    }
    return value;
};

const textOf = (value: unknown, what: string): string => {
    if (typeof value !== 'string') {
        throw invalid(`${what} is not text.`);
    }
    return value;
};

const numberOf = (value: unknown, what: string): number => {
    if (typeof value !== 'number') {
        throw invalid(`${what} is not a number.`);
    }
    return value;
};

const wholeOf = (value: unknown, what: string, least = -Infinity, most = Infinity): number => {
    const whole = numberOf(value, what);
    if (!Number.isInteger(whole) || whole < least || whole > most) {
        throw invalid(`${what} is not a whole number in its range.`);
    }
    return whole;
};

const measuredWeightOf = (value: unknown, what: string): number => {
    const lb = numberOf(value, what);
    if (!isMeasuredWeight(lb)) {
        throw invalid(`${what} is not above 0 lb with at most one decimal.`);
    }
    return lb;
};

const activityLevelOf = (value: unknown, what: string): Cat['activityLevel'] => {
    const level = ACTIVITY_LEVELS.find((known) => known === value);
    if (level === undefined) {
        throw invalid(`${what} is not low, normal or high.`);
    }
    return level;
};

const parsePellets = (value: unknown, cat: string): Cat['pellets'] => {
    const pellets = listOf(value, `${cat}'s Pellets`).map((raw) => {
        const food = fieldsOf(raw, `one of ${cat}'s Pellets`);
        return {
            foodId: textOf(food.foodId, `a food identifier of ${cat}`),
            share: wholeOf(food.share, `a Share of ${cat}`, 0),
        };
    });
    const total = totalOf(pellets);
    if (pellets.length > 0 && total !== WHOLE_PERCENT) {
        throw invalid(`the Shares of ${cat} add up to ${total}%, not ${WHOLE_PERCENT}%.`);
    }
    return pellets;
};

const parseWetFoods = (value: unknown, cat: string): Cat['wetFoods'] =>
    listOf(value, `${cat}'s Wet foods`).map((raw) => {
        const wetFood = fieldsOf(raw, `one of ${cat}'s Wet foods`);
        const foodId = textOf(wetFood.foodId, `a food identifier of ${cat}`);
        const cans = {
            morningQuarterCans: wholeOf(wetFood.morningQuarterCans, `the morning Cans of ${foodId} for ${cat}`, 0),
            eveningQuarterCans: wholeOf(wetFood.eveningQuarterCans, `the evening Cans of ${foodId} for ${cat}`, 0),
        };
        return wetFood.column === undefined
            ? { foodId, ...cans }
            : { foodId, column: textOf(wetFood.column, `the guide column of ${foodId} for ${cat}`), ...cans };
    });

const parseCat = (raw: unknown, format: ReadSettingsFile['formatVersion']): Cat => {
    const fields = fieldsOf(raw, 'a Cat');
    const id = textOf(fields.id, 'the identifier of a Cat');
    const cat: Cat = {
        id,
        name: textOf(fields.name, `the name of ${id}`),
        referenceWeightLb: numberOf(fields.referenceWeightLb, `the Reference weight of ${id}`),
        activityLevel: activityLevelOf(fields.activityLevel, `the Activity level of ${id}`),
        portionSize: wholeOf(fields.portionSize, `the Portion size of ${id}`),
        morningShare: wholeOf(fields.morningShare, `the Morning share of ${id}`, 0, 100),
        pellets: parsePellets(fields.pellets, id),
        wetFoods: parseWetFoods(fields.wetFoods, id),
    };
    const weighed =
        fields.measuredWeightLb === undefined
            ? cat
            : { ...cat, measuredWeightLb: measuredWeightOf(fields.measuredWeightLb, `the Measured weight of ${id}`) };
    // Format 1 holds no Calorie target: a field of that name is not read.
    return format === FORMAT_BEFORE_TARGETS || fields.calorieTarget === undefined
        ? weighed
        : { ...weighed, calorieTarget: wholeOf(fields.calorieTarget, `the Calorie target of ${id}`, 1) };
};

// The file comes from the Owner's Drive, where anything may have changed it: it is checked whole.
export const parseSettingsFile = (raw: unknown): ReadSettingsFile => {
    const fields = fieldsOf(raw, 'the file');
    const format = fields.formatVersion;
    if (format !== FILE_FORMAT && format !== FORMAT_BEFORE_TARGETS) {
        throw invalid(`the format version is not ${FORMAT_BEFORE_TARGETS} or ${FILE_FORMAT}.`);
    }
    const cats = listOf(fields.cats, 'the Cats').map((cat) => parseCat(cat, format));
    const ids = cats.map(({ id }) => id);
    const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
    if (repeated !== undefined) {
        throw invalid(`${repeated} is the identifier of two Cats.`);
    }
    return { formatVersion: format, cats };
};
