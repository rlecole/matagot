import { useEffect } from 'react';
import { type CalorieSuggestions, calorieSuggestionsOf } from '@/domain/calories/calorieSuggestions';
import { type DaysCaloriesShown, daysCaloriesAgainstTarget, withCalorieTarget } from '@/domain/calories/calorieTarget';
import { type CanStep, doesCatEatWetFoodAndPellets } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import { foodsOfferedToAdd } from '@/domain/cat/choicesOffered';
import type { Food } from '@/domain/food/food';
import { caloriesOfEachFood, type FoodCaloriesShown } from '@/domain/calories/foodCalories';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { chooseColumn } from '@/domain/food/guideColumns';
import { chooseServingTime } from '@/domain/cat/chooseServingTime';
import { servingTimeIn } from '@/domain/ration/servingTime';
import { mealsServed, type MealsServed } from '@/domain/ration/mealsServed';
import { withMeasuredWeight } from '@/domain/cat/measuredWeight';
import { isSplitByMorningShare } from '@/domain/ration/morningShare';
import { addOfferedPellets, removePellets, withDailyGrams, withPercentOfTarget } from '@/domain/cat/pellets';
import { addOfferedWetFood, removeWetFood } from '@/domain/cat/wetFoods';
import { type PelletsShown, pelletsShown, type WetFoodShown, wetFoodsShown } from '../foodsShown';
import { type MorningShareEnds, morningShareEnds } from '../morningShareEnds';
import { calorieTargetIn, dailyGramsIn, measuredWeightIn, morningShareIn, percentOfTargetIn } from '../typedText';

export interface SettingsScreenValues {
    // Never empty, so the screen always has a title.
    heading: string;
    meals: MealsServed;
    // Undefined for a Cat served nothing.
    day: DaysCaloriesShown | undefined;
    calorieSuggestions: CalorieSuggestions;
    foodsCalories: readonly FoodCaloriesShown[];
    pellets: readonly PelletsShown[];
    pelletsToAdd: readonly Food[];
    morningShareEnds: MorningShareEnds;
    // False when no food is served at both Meals: the Serving times set the split, and the slider is greyed out.
    isSplitByMorningShare: boolean;
    wetFoods: readonly WetFoodShown[];
    wetFoodsToAdd: readonly Food[];
    // The line saying a Can step moves the Pellets, under the Wet food title.
    isCanStepLineShown: boolean;
    // Copies the Suggested calorie target into the Calorie target as a Try-out.
    handleUseCalorieSuggestion: () => void;
    handleSetMeasuredWeight: (text: string) => void;
    handleSetCalorieTarget: (text: string) => void;
    handleRename: (name: string) => void;
    // Each takes the value of the list it comes from.
    handleAddPellets: (value: string) => void;
    handleRemovePellets: (foodId: string) => void;
    handleSetDailyGrams: (foodId: string, text: string) => void;
    handleSetPercentOfTarget: (foodId: string, text: string) => void;
    handleSetMorningShare: (value: string) => void;
    handleAddWetFood: (value: string) => void;
    handleRemoveWetFood: (foodId: string) => void;
    handleChooseColumn: (foodId: string, value: string) => void;
    handleChooseServingTime: (foodId: string, value: string) => void;
    handleStepCans: (step: CanStep) => void;
}

// A change the rule refuses (a food not offered, a column the guide does not offer, a percent with no Calorie target)
// leaves the Cat as it is.
const changeUnlessRefused = (onChange: (cat: Cat) => void, changed: Cat | undefined): void => {
    if (changed !== undefined) {
        onChange(changed);
    }
};

// A text that its field refuses leaves the Cat as it is.
const changeUnlessTextRefused = <Value>(
    onChange: (cat: Cat) => void,
    typed: Value | 'refused',
    changedTo: (value: Value) => Cat | undefined,
): void => {
    if (typed !== 'refused') {
        changeUnlessRefused(onChange, changedTo(typed));
    }
};

// A Can step goes to the Try-out as the card's does, so both screens step the Cans one way.
export function useSettingsScreen(
    cat: Cat,
    catalog: FoodCatalog,
    onChange: (cat: Cat) => void,
    onStepCans: (step: CanStep) => void,
): SettingsScreenValues {
    // The home screen may be scrolled down to the Cat's card; its settings start at the top.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [cat.id]);

    const calorieSuggestions = calorieSuggestionsOf(cat, catalog);
    const meals = mealsServed(cat, catalog);

    return {
        heading: cat.name.trim() === '' ? 'Unnamed' : cat.name,
        meals,
        day: daysCaloriesAgainstTarget(meals.ration, cat.calorieTarget),
        calorieSuggestions,
        foodsCalories: caloriesOfEachFood(cat, catalog),
        pellets: pelletsShown(cat, catalog),
        pelletsToAdd: foodsOfferedToAdd(cat, catalog, 'pellets'),
        morningShareEnds: morningShareEnds(cat),
        isSplitByMorningShare: isSplitByMorningShare(cat),
        wetFoods: wetFoodsShown(cat, catalog),
        wetFoodsToAdd: foodsOfferedToAdd(cat, catalog, 'wet'),
        isCanStepLineShown: doesCatEatWetFoodAndPellets(cat),
        handleUseCalorieSuggestion: () => {
            const { target } = calorieSuggestions;
            if (target.status === 'suggested') {
                onChange(withCalorieTarget(cat, target.kcal));
            }
        },
        handleSetMeasuredWeight: (text) =>
            changeUnlessTextRefused(onChange, measuredWeightIn(text), (lb) => withMeasuredWeight(cat, lb)),
        handleSetCalorieTarget: (text) =>
            changeUnlessTextRefused(onChange, calorieTargetIn(text), (kcal) => withCalorieTarget(cat, kcal)),
        handleRename: (name) => onChange({ ...cat, name }),
        handleAddPellets: (value) => changeUnlessRefused(onChange, addOfferedPellets(cat, catalog, value)),
        handleRemovePellets: (foodId) => onChange(removePellets(cat, foodId)),
        handleSetDailyGrams: (foodId, text) =>
            changeUnlessTextRefused(onChange, dailyGramsIn(text), (dailyGrams) =>
                withDailyGrams(cat, foodId, dailyGrams),
            ),
        handleSetPercentOfTarget: (foodId, text) =>
            changeUnlessTextRefused(onChange, percentOfTargetIn(text), (percent) =>
                withPercentOfTarget(cat, catalog, foodId, percent),
            ),
        handleSetMorningShare: (value) =>
            changeUnlessTextRefused(onChange, morningShareIn(value), (morningShare) => ({ ...cat, morningShare })),
        handleAddWetFood: (value) => changeUnlessRefused(onChange, addOfferedWetFood(cat, catalog, value)),
        handleRemoveWetFood: (foodId) => onChange(removeWetFood(cat, foodId)),
        handleChooseColumn: (foodId, value) => changeUnlessRefused(onChange, chooseColumn(cat, catalog, foodId, value)),
        handleChooseServingTime: (foodId, value) => {
            const servingTime = servingTimeIn(value);
            if (servingTime !== undefined) {
                onChange(chooseServingTime(cat, foodId, servingTime));
            }
        },
        handleStepCans: onStepCans,
    };
}
