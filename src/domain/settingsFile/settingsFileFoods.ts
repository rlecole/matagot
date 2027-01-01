import type { Cat } from '@/domain/cat/cat';
import { DomainError } from '@/domain/domainError';
import { AT_BOTH_MEALS, SERVING_TIMES, servingTimeIn, type ServingTime } from '@/domain/ration/servingTime';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import type { CatWithMealCans } from './catWithMealCans';
import type { FormerCat } from './formerCat';
import type { CatBeforePelletsServingTimes } from './settingsFile';
import { type Fields, fieldsOf, invalid, listOf, textOf, wholeOf } from './settingsFileFields';

// The foods of a Cat, each with its identifier, which every format holds, and the fields its format holds.
const foodsOf = <Food>(
    value: unknown,
    kind: 'Pellets' | 'Wet foods',
    cat: string,
    foodOf: (food: Fields, foodId: string) => Food | DomainError,
): readonly Food[] | DomainError => {
    const listed = listOf(value, `${cat}'s ${kind}`);
    if (listed instanceof DomainError) {
        return listed;
    }
    const foods: Food[] = [];
    for (const raw of listed) {
        const fields = fieldsOf(raw, `one of ${cat}'s ${kind}`);
        if (fields instanceof DomainError) {
            return fields;
        }
        const foodId = textOf(fields.foodId, `a food identifier of ${cat}`);
        if (foodId instanceof DomainError) {
            return foodId;
        }
        const food = foodOf(fields, foodId);
        if (food instanceof DomainError) {
            return food;
        }
        foods.push(food);
    }
    return foods;
};

// A food's guide column, the same in every format that holds one.
const columnIn = (food: Fields, foodId: string, cat: string): { readonly column?: string | DomainError } =>
    food.column === undefined ? {} : { column: textOf(food.column, `the guide column of ${foodId} for ${cat}`) };

const servingTimeOf = (food: Fields, foodId: string, cat: string): ServingTime | DomainError =>
    servingTimeIn(food.servingTime) ??
    invalid(`the Serving time of ${foodId} for ${cat} is not ${SERVING_TIMES.join(', ')}.`);

const dailyGramsOf = (food: Fields, cat: string): number | DomainError =>
    wholeOf(food.dailyGrams, `the daily grams of a pellet food of ${cat}`, 0);

// The Pellets of a Cat, each with the Serving time its format gives it.
const pelletsWith = <Time extends ServingTime>(
    value: unknown,
    cat: string,
    servingTimeOfFood: (food: Fields, foodId: string) => Time | DomainError,
) =>
    foodsOf(value, 'Pellets', cat, (food, foodId) => {
        const dailyGrams = dailyGramsOf(food, cat);
        if (dailyGrams instanceof DomainError) {
            return dailyGrams;
        }
        const { column } = columnIn(food, foodId, cat);
        if (column instanceof DomainError) {
            return column;
        }
        const servingTime = servingTimeOfFood(food, foodId);
        if (servingTime instanceof DomainError) {
            return servingTime;
        }
        return { foodId, dailyGrams, ...(column === undefined ? {} : { column }), servingTime };
    });

export const parsePellets = (value: unknown, cat: string): Cat['pellets'] | DomainError =>
    pelletsWith(value, cat, (food, foodId) => servingTimeOf(food, foodId, cat));

// Before format 7 no pellet food held a Serving time: a field of that name is not read, and each opens at both Meals.
export const parsePelletsAtBothMeals = (
    value: unknown,
    cat: string,
): CatBeforePelletsServingTimes['pellets'] | DomainError => pelletsWith(value, cat, () => AT_BOTH_MEALS);

// Before format 6 the Pellets held no guide column: a field of that name is not read.
export const parsePelletsWithNoColumn = (value: unknown, cat: string): Cat['pellets'] | DomainError =>
    foodsOf(value, 'Pellets', cat, (food, foodId) => {
        const dailyGrams = dailyGramsOf(food, cat);
        return dailyGrams instanceof DomainError ? dailyGrams : { foodId, dailyGrams, servingTime: AT_BOTH_MEALS };
    });

export const parseSharedPellets = (value: unknown, cat: string): FormerCat['pellets'] | DomainError => {
    const pellets = foodsOf(value, 'Pellets', cat, (food, foodId) => {
        const share = wholeOf(food.share, `a Share of ${cat}`, 0);
        return share instanceof DomainError ? share : { foodId, share };
    });
    if (pellets instanceof DomainError) {
        return pellets;
    }
    const total = pellets.reduce((sum, { share }) => sum + share, 0);
    return pellets.length > 0 && total !== WHOLE_PERCENT
        ? invalid(`the Shares of ${cat} add up to ${total}%, not ${WHOLE_PERCENT}%.`)
        : pellets;
};

// The Wet foods of a Cat, each with its Cans as its format holds them.
const wetFoodsWith = <Cans extends object>(
    value: unknown,
    cat: string,
    cansOf: (food: Fields, foodId: string) => Cans | DomainError,
) =>
    foodsOf(value, 'Wet foods', cat, (food, foodId) => {
        const { column } = columnIn(food, foodId, cat);
        if (column instanceof DomainError) {
            return column;
        }
        const cans = cansOf(food, foodId);
        if (cans instanceof DomainError) {
            return cans;
        }
        return { foodId, ...(column === undefined ? {} : { column }), ...cans };
    });

export const parseWetFoods = (value: unknown, cat: string): Cat['wetFoods'] | DomainError =>
    wetFoodsWith(value, cat, (food, foodId) => {
        const dailyQuarterCans = wholeOf(food.dailyQuarterCans, `the daily Cans of ${foodId} for ${cat}`, 0);
        if (dailyQuarterCans instanceof DomainError) {
            return dailyQuarterCans;
        }
        const servingTime = servingTimeOf(food, foodId, cat);
        return servingTime instanceof DomainError ? servingTime : { dailyQuarterCans, servingTime };
    });

export const parseMealCans = (value: unknown, cat: string): CatWithMealCans['wetFoods'] | DomainError =>
    wetFoodsWith(value, cat, (food, foodId) => {
        const morningQuarterCans = wholeOf(food.morningQuarterCans, `the morning Cans of ${foodId} for ${cat}`, 0);
        if (morningQuarterCans instanceof DomainError) {
            return morningQuarterCans;
        }
        const eveningQuarterCans = wholeOf(food.eveningQuarterCans, `the evening Cans of ${foodId} for ${cat}`, 0);
        return eveningQuarterCans instanceof DomainError
            ? eveningQuarterCans
            : { morningQuarterCans, eveningQuarterCans };
    });
