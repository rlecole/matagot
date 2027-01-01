import type { Cat } from '@/domain/cat/cat';
import { DomainError } from '@/domain/domainError';
import type { CatWithMealCans } from './catWithMealCans';
import type { FormerCat } from './formerCat';
import type { CatWithActivityLevel } from './catWithActivityLevel';

// The version of the file's format, raised when its shape changes.
export const FILE_FORMAT = 7;
// The format with no Calorie targets.
export const FORMAT_BEFORE_TARGETS = 1;
// The format with a Portion size and Shares in place of each pellet food's daily grams.
export const FORMAT_BEFORE_GRAMS = 2;
export const FORMER_FORMATS = [FORMAT_BEFORE_TARGETS, FORMAT_BEFORE_GRAMS] as const;
// The format with a Reference weight for each Cat, which is not read, and each Wet food's Cans at each Meal.
export const FORMAT_WITH_REFERENCE_WEIGHTS = 3;
// The format with each Wet food's Cans at each Meal, and a Morning share of the Pellets only.
export const FORMAT_BEFORE_SERVING_TIMES = 4;
export const FORMATS_WITH_MEAL_CANS = [FORMAT_WITH_REFERENCE_WEIGHTS, FORMAT_BEFORE_SERVING_TIMES] as const;
// The format with one Activity level for each Cat, and no guide column on its Pellets.
export const FORMAT_WITH_ACTIVITY_LEVELS = 5;
// The format with no Serving time for a pellet food: each is at both Meals.
export const FORMAT_BEFORE_PELLETS_SERVING_TIMES = 6;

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

interface SettingsFileWithActivityLevels {
    readonly formatVersion: typeof FORMAT_WITH_ACTIVITY_LEVELS;
    readonly cats: readonly CatWithActivityLevel[];
}

// A Cat as a file of the format before Serving times of Pellets holds it: each pellet food at both Meals.
export interface CatBeforePelletsServingTimes extends Omit<Cat, 'pellets'> {
    readonly pellets: readonly (Cat['pellets'][number] & { readonly servingTime: 'both' })[];
}

interface SettingsFileBeforePelletsServingTimes {
    readonly formatVersion: typeof FORMAT_BEFORE_PELLETS_SERVING_TIMES;
    readonly cats: readonly CatBeforePelletsServingTimes[];
}

export type ReadSettingsFile =
    | SettingsFile
    | SettingsFileBeforePelletsServingTimes
    | SettingsFileWithActivityLevels
    | FormerSettingsFile
    | SettingsFileWithMealCans;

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

// Reported to the Owner, never written over: the revision names the file in the store, and the message says what
// is wrong in it.
export class UnreadableSettingsFile extends DomainError {
    readonly revision: string;

    // The refusal is the cause, unless it stands for an earlier error, such as the parsing error of a file not JSON.
    constructor(revision: string, refusal: DomainError, cause: Error = refusal) {
        super('invalid', refusal.message, { cause });
        this.revision = revision;
    }
}
