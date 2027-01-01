import { DomainError } from '@/domain/domainError';
import { ACTIVITY_LEVELS, type ActivityLevel } from '@/domain/food/food';
import { isCalorieTarget } from '@/domain/calories/calorieTarget';
import { isMeasuredWeight } from '@/domain/cat/measuredWeight';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import type { FormerCat } from './formerCat';
import {
    FILE_FORMAT,
    FORMAT_BEFORE_GRAMS,
    FORMAT_BEFORE_PELLETS_SERVING_TIMES,
    FORMAT_BEFORE_SERVING_TIMES,
    FORMAT_BEFORE_TARGETS,
    FORMAT_WITH_ACTIVITY_LEVELS,
    FORMAT_WITH_REFERENCE_WEIGHTS,
    FORMATS_WITH_MEAL_CANS,
    FORMER_FORMATS,
    type ReadSettingsFile,
} from './settingsFile';
import { type Fields, fieldsOf, invalid, listOf, numberOf, textOf, wholeOf } from './settingsFileFields';
import {
    parseMealCans,
    parsePellets,
    parsePelletsAtBothMeals,
    parsePelletsWithNoColumn,
    parseSharedPellets,
    parseWetFoods,
} from './settingsFileFoods';

type Format = ReadSettingsFile['formatVersion'];

// None when the file holds none.
const measuredWeightOf = (value: unknown, what: string): number | undefined | DomainError => {
    if (value === undefined) {
        return undefined;
    }
    const lb = numberOf(value, what);
    return lb instanceof DomainError || isMeasuredWeight(lb)
        ? lb
        : invalid(`${what} is not above 0 lb with at most one decimal.`);
};

// None when the file holds none. Format 1 holds no Calorie target: a field of that name is not read.
const calorieTargetOf = (value: unknown, format: Format, what: string): number | undefined | DomainError => {
    if (format === FORMAT_BEFORE_TARGETS || value === undefined) {
        return undefined;
    }
    const kcal = numberOf(value, what);
    return kcal instanceof DomainError || isCalorieTarget(kcal)
        ? kcal
        : invalid(`${what} is not a whole number in its range.`);
};

const activityLevelOf = (fields: Fields, cat: string): ActivityLevel | DomainError =>
    ACTIVITY_LEVELS.find((known) => known === fields.activityLevel) ??
    invalid(`the Activity level of ${cat} is not low, normal or high.`);

// Every field the formats share, with those only the Cat's format holds. Only a Former Cat's Reference weight is read.
const parseCatWith = <FormatFields extends object>(
    raw: unknown,
    format: Format,
    formatFieldsOf: (fields: Fields, cat: string) => FormatFields | DomainError,
) => {
    const fields = fieldsOf(raw, 'a Cat');
    if (fields instanceof DomainError) {
        return fields;
    }
    const id = textOf(fields.id, 'the identifier of a Cat');
    if (id instanceof DomainError) {
        return id;
    }
    const name = textOf(fields.name, `the name of ${id}`);
    if (name instanceof DomainError) {
        return name;
    }
    const morningShare = wholeOf(fields.morningShare, `the Morning share of ${id}`, 0, WHOLE_PERCENT);
    if (morningShare instanceof DomainError) {
        return morningShare;
    }
    const measuredWeightLb = measuredWeightOf(fields.measuredWeightLb, `the Measured weight of ${id}`);
    if (measuredWeightLb instanceof DomainError) {
        return measuredWeightLb;
    }
    const calorieTarget = calorieTargetOf(fields.calorieTarget, format, `the Calorie target of ${id}`);
    if (calorieTarget instanceof DomainError) {
        return calorieTarget;
    }
    const formatFields = formatFieldsOf(fields, id);
    if (formatFields instanceof DomainError) {
        return formatFields;
    }
    return {
        id,
        name,
        morningShare,
        ...(measuredWeightLb === undefined ? {} : { measuredWeightLb }),
        ...(calorieTarget === undefined ? {} : { calorieTarget }),
        ...formatFields,
    };
};

const parseCat = <Pellets>(
    raw: unknown,
    format: Format,
    pelletsOf: (value: unknown, cat: string) => Pellets | DomainError,
) =>
    parseCatWith(raw, format, (fields, cat) => {
        const pellets = pelletsOf(fields.pellets, cat);
        if (pellets instanceof DomainError) {
            return pellets;
        }
        const wetFoods = parseWetFoods(fields.wetFoods, cat);
        return wetFoods instanceof DomainError ? wetFoods : { pellets, wetFoods };
    });

const parseCatWithOneActivityLevel = <WetFoods>(
    raw: unknown,
    format: Format,
    wetFoodsOf: (value: unknown, cat: string) => WetFoods | DomainError,
) =>
    parseCatWith(raw, format, (fields, cat) => {
        const activityLevel = activityLevelOf(fields, cat);
        if (activityLevel instanceof DomainError) {
            return activityLevel;
        }
        const pellets = parsePelletsWithNoColumn(fields.pellets, cat);
        if (pellets instanceof DomainError) {
            return pellets;
        }
        const wetFoods = wetFoodsOf(fields.wetFoods, cat);
        return wetFoods instanceof DomainError ? wetFoods : { activityLevel, pellets, wetFoods };
    });

const parseFormerCat = (raw: unknown, format: Format): FormerCat | DomainError =>
    parseCatWith(raw, format, (fields, cat) => {
        const activityLevel = activityLevelOf(fields, cat);
        if (activityLevel instanceof DomainError) {
            return activityLevel;
        }
        const referenceWeightLb = numberOf(fields.referenceWeightLb, `the Reference weight of ${cat}`);
        if (referenceWeightLb instanceof DomainError) {
            return referenceWeightLb;
        }
        const portionSize = wholeOf(fields.portionSize, `the Portion size of ${cat}`);
        if (portionSize instanceof DomainError) {
            return portionSize;
        }
        const pellets = parseSharedPellets(fields.pellets, cat);
        if (pellets instanceof DomainError) {
            return pellets;
        }
        const wetFoods = parseMealCans(fields.wetFoods, cat);
        return wetFoods instanceof DomainError
            ? wetFoods
            : { activityLevel, referenceWeightLb, portionSize, pellets, wetFoods };
    });

const FORMATS: readonly Format[] = [
    ...FORMER_FORMATS,
    ...FORMATS_WITH_MEAL_CANS,
    FORMAT_WITH_ACTIVITY_LEVELS,
    FORMAT_BEFORE_PELLETS_SERVING_TIMES,
    FILE_FORMAT,
];

const formatOf = (value: unknown): Format | DomainError =>
    FORMATS.find((known) => known === value) ?? invalid(`the format version is not one of ${FORMATS.join(', ')}.`);

// The Cats of a file, in its order, each read as its format holds it.
const catsOf = <FileFormat extends Format, FileCat>(
    format: FileFormat,
    listed: readonly unknown[],
    catOf: (raw: unknown, format: FileFormat) => FileCat | DomainError,
): { readonly formatVersion: FileFormat; readonly cats: readonly FileCat[] } | DomainError => {
    const cats: FileCat[] = [];
    for (const raw of listed) {
        const cat = catOf(raw, format);
        if (cat instanceof DomainError) {
            return cat;
        }
        cats.push(cat);
    }
    return { formatVersion: format, cats };
};

const parseCats = (format: Format, listed: readonly unknown[]): ReadSettingsFile | DomainError => {
    switch (format) {
        case FILE_FORMAT:
            return catsOf(format, listed, (cat) => parseCat(cat, format, parsePellets));
        case FORMAT_BEFORE_PELLETS_SERVING_TIMES:
            return catsOf(format, listed, (cat) => parseCat(cat, format, parsePelletsAtBothMeals));
        case FORMAT_WITH_ACTIVITY_LEVELS:
            return catsOf(format, listed, (cat) => parseCatWithOneActivityLevel(cat, format, parseWetFoods));
        case FORMAT_WITH_REFERENCE_WEIGHTS:
        case FORMAT_BEFORE_SERVING_TIMES:
            return catsOf(format, listed, (cat) => parseCatWithOneActivityLevel(cat, format, parseMealCans));
        case FORMAT_BEFORE_TARGETS:
        case FORMAT_BEFORE_GRAMS:
            return catsOf(format, listed, parseFormerCat);
    }
};

// The file comes from the Owner's Drive, where anything may have changed it: it is checked whole.
export const parseSettingsFile = (raw: unknown): ReadSettingsFile | DomainError => {
    const fields = fieldsOf(raw, 'the file');
    if (fields instanceof DomainError) {
        return fields;
    }
    const format = formatOf(fields.formatVersion);
    if (format instanceof DomainError) {
        return format;
    }
    const listed = listOf(fields.cats, 'the Cats');
    if (listed instanceof DomainError) {
        return listed;
    }
    const settingsFile = parseCats(format, listed);
    if (settingsFile instanceof DomainError) {
        return settingsFile;
    }
    const ids = settingsFile.cats.map(({ id }) => id);
    const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
    return repeated === undefined ? settingsFile : invalid(`${repeated} is the identifier of two Cats.`);
};
