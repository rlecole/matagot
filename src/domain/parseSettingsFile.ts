import type { Cat, FoodEaten } from './cat';
import type { CatWithMealCans } from './catWithMealCans';
import { ACTIVITY_LEVELS, type ActivityLevel } from './food';
import { columnField } from './guideColumns';
import type { FormerCat } from './formerCat';
import type { CatWithActivityLevel } from './catWithActivityLevel';
import { isCalorieTarget } from './calorieTarget';
import { isMeasuredWeight } from './measuredWeight';
import { AT_BOTH_MEALS, SERVING_TIMES, servingTimeIn, type ServingTime } from './servingTime';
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
    type CatBeforePelletsServingTimes,
    type ReadSettingsFile,
} from './settingsFile';
import { type Fields, fieldsOf, invalid, listOf, numberOf, textOf, wholeOf } from './settingsFileFields';
import { WHOLE_PERCENT } from './wholePercent';

type Format = ReadSettingsFile['formatVersion'];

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

const activityLevelOf = (value: unknown, what: string): ActivityLevel => {
    const level = ACTIVITY_LEVELS.find((known) => known === value);
    if (level === undefined) {
        throw invalid(`${what} is not low, normal or high.`);
    }
    return level;
};

const parseServingTime = (value: unknown, what: string): ServingTime => {
    const servingTime = servingTimeIn(value);
    if (servingTime === undefined) {
        throw invalid(`${what} is not ${SERVING_TIMES.join(', ')}.`);
    }
    return servingTime;
};

const pelletsListOf = (value: unknown, cat: string): readonly Fields[] =>
    listOf(value, `${cat}'s Pellets`).map((raw) => fieldsOf(raw, `one of ${cat}'s Pellets`));

// A food's guide column, the same in every format that holds one.
const columnIn = (food: Fields, foodId: string, cat: string): Pick<FoodEaten, 'column'> =>
    columnField(
        food.column === undefined ? undefined : textOf(food.column, `the guide column of ${foodId} for ${cat}`),
    );

type PelletsAtBothMeals = CatBeforePelletsServingTimes['pellets'][number];

// Before format 7 no pellet food held a Serving time: a field of that name is not read, and each opens at both Meals.
const pelletsFoodOf = (food: Fields, cat: string): PelletsAtBothMeals => ({
    foodId: textOf(food.foodId, `a food identifier of ${cat}`),
    dailyGrams: wholeOf(food.dailyGrams, `the daily grams of a pellet food of ${cat}`, 0),
    servingTime: AT_BOTH_MEALS,
});

const pelletsWithColumnOf = (food: Fields, cat: string): PelletsAtBothMeals => {
    const pellets = pelletsFoodOf(food, cat);
    return { ...pellets, ...columnIn(food, pellets.foodId, cat) };
};

const parsePellets = (value: unknown, cat: string): Cat['pellets'] =>
    pelletsListOf(value, cat).map((food) => {
        const pellets = pelletsWithColumnOf(food, cat);
        return {
            ...pellets,
            servingTime: parseServingTime(food.servingTime, `the Serving time of ${pellets.foodId} for ${cat}`),
        };
    });

const parsePelletsAtBothMeals = (value: unknown, cat: string): CatBeforePelletsServingTimes['pellets'] =>
    pelletsListOf(value, cat).map((food) => pelletsWithColumnOf(food, cat));

// Before format 6 the Pellets held no guide column: a field of that name is not read.
const parsePelletsWithNoColumn = (value: unknown, cat: string): Cat['pellets'] =>
    pelletsListOf(value, cat).map((food) => pelletsFoodOf(food, cat));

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

// Each Wet food's identifier and guide column, the same in every format, with the Cans its format holds.
const parseWetFoodsWith = <Cans extends object>(
    value: unknown,
    cat: string,
    cansOf: (wetFood: Fields, foodId: string) => Cans,
): readonly (FoodEaten & Cans)[] =>
    listOf(value, `${cat}'s Wet foods`).map((raw) => {
        const wetFood = fieldsOf(raw, `one of ${cat}'s Wet foods`);
        const foodId = textOf(wetFood.foodId, `a food identifier of ${cat}`);
        return { foodId, ...columnIn(wetFood, foodId, cat), ...cansOf(wetFood, foodId) };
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

// Every field but the Pellets and the Wet foods, the same in every format but the Calorie target, which format 1
// does not hold: a field of that name is not read. Only a Former Cat's Reference weight is read, by its own parser,
// and the Activity level of the formats that hold one, by parseCatFieldsWithActivityLevel.
const parseCatFields = (fields: Fields, format: Format): Omit<Cat, 'pellets' | 'wetFoods'> => {
    const id = textOf(fields.id, 'the identifier of a Cat');
    const cat = {
        id,
        name: textOf(fields.name, `the name of ${id}`),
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

const parseCatFieldsWithActivityLevel = (
    fields: Fields,
    format: Format,
): Omit<CatWithActivityLevel, 'pellets' | 'wetFoods'> => {
    const cat = parseCatFields(fields, format);
    return { ...cat, activityLevel: activityLevelOf(fields.activityLevel, `the Activity level of ${cat.id}`) };
};

const parseCat = <Pellets>(
    raw: unknown,
    format: Format,
    pelletsOf: (value: unknown, cat: string) => Pellets,
): Omit<Cat, 'pellets'> & { readonly pellets: Pellets } => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFields(fields, format);
    return {
        ...cat,
        pellets: pelletsOf(fields.pellets, cat.id),
        wetFoods: parseWetFoods(fields.wetFoods, cat.id),
    };
};

const parseCatWithActivityLevel = (raw: unknown): CatWithActivityLevel => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFieldsWithActivityLevel(fields, FORMAT_WITH_ACTIVITY_LEVELS);
    return {
        ...cat,
        pellets: parsePelletsWithNoColumn(fields.pellets, cat.id),
        wetFoods: parseWetFoods(fields.wetFoods, cat.id),
    };
};

const parseCatWithMealCans = (raw: unknown, format: Format): CatWithMealCans => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFieldsWithActivityLevel(fields, format);
    return {
        ...cat,
        pellets: parsePelletsWithNoColumn(fields.pellets, cat.id),
        wetFoods: parseMealCans(fields.wetFoods, cat.id),
    };
};

const parseFormerCat = (raw: unknown, format: Format): FormerCat => {
    const fields = fieldsOf(raw, 'a Cat');
    const cat = parseCatFieldsWithActivityLevel(fields, format);
    return {
        ...cat,
        referenceWeightLb: numberOf(fields.referenceWeightLb, `the Reference weight of ${cat.id}`),
        portionSize: wholeOf(fields.portionSize, `the Portion size of ${cat.id}`),
        pellets: parseSharedPellets(fields.pellets, cat.id),
        wetFoods: parseMealCans(fields.wetFoods, cat.id),
    };
};

const FORMATS: readonly Format[] = [
    ...FORMER_FORMATS,
    ...FORMATS_WITH_MEAL_CANS,
    FORMAT_WITH_ACTIVITY_LEVELS,
    FORMAT_BEFORE_PELLETS_SERVING_TIMES,
    FILE_FORMAT,
];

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
            return { formatVersion: format, cats: listed.map((cat) => parseCat(cat, format, parsePellets)) };
        case FORMAT_BEFORE_PELLETS_SERVING_TIMES:
            return { formatVersion: format, cats: listed.map((cat) => parseCat(cat, format, parsePelletsAtBothMeals)) };
        case FORMAT_WITH_ACTIVITY_LEVELS:
            return { formatVersion: format, cats: listed.map(parseCatWithActivityLevel) };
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
