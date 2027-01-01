import { useEffect } from 'react';
import {
    calorieSuggestionsOf,
    type GuideCalories,
    type SuggestedCalorieTarget,
} from '@/domain/calories/calorieSuggestions';
import { type DaysCaloriesShown, daysCaloriesAgainstTarget, withCalorieTarget } from '@/domain/calories/calorieTarget';
import type { CanStep } from '@/domain/cat/cans';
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
import { isCanStepLineShown } from '../canStepLine';
import { type PelletsShown, pelletsShown, type WetFoodShown, wetFoodsShown } from '../foodsShown';
import { type MorningShareEnds, morningShareEnds } from '../morningShareEnds';
import { calorieTargetIn, dailyGramsIn, measuredWeightIn, morningShareIn, percentOfTargetIn } from '../typedText';

// What the Pellets group and the Wet food group both take, under the names of their props.
interface FoodGroupValues {
    foodsCalories: readonly FoodCaloriesShown[];
    guideCalories: readonly GuideCalories[];
    // Each takes the value of the list it comes from.
    onChooseColumn: (foodId: string, value: string) => void;
    onChooseServingTime: (foodId: string, value: string) => void;
}

interface PelletsGroupValues extends FoodGroupValues {
    pellets: readonly PelletsShown[];
    pelletsToAdd: readonly Food[];
    // Takes the value of the list it comes from.
    onAddPellets: (value: string) => void;
    onRemovePellets: (foodId: string) => void;
    onSetDailyGrams: (foodId: string, text: string) => void;
    onSetPercentOfTarget: (foodId: string, text: string) => void;
}

interface WetFoodGroupValues extends FoodGroupValues {
    wetFoods: readonly WetFoodShown[];
    // The line saying a Can step moves the Pellets, under the Wet food title.
    isCanStepLineShown: boolean;
    wetFoodsToAdd: readonly Food[];
    // Takes the value of the list it comes from.
    onAddWetFood: (value: string) => void;
    onRemoveWetFood: (foodId: string) => void;
    onStepCans: (step: CanStep) => void;
}

interface CalorieTargetFieldValues {
    calorieTarget: number | undefined;
    suggestion: SuggestedCalorieTarget;
    onChange: (text: string) => void;
    // Copies the Suggested calorie target into the Calorie target as a Try-out.
    onUseSuggestion: () => void;
}

interface MorningShareSliderValues {
    morningShare: number;
    ends: MorningShareEnds;
    // True when no food is served at both Meals: the Serving times set the split.
    isDisabled: boolean;
    onChange: (value: string) => void;
}

// What the settings view takes, under the names of its props.
export interface SettingsScreenValues {
    // Never empty, so the screen always has a title.
    heading: string;
    meals: MealsServed;
    // Undefined for a Cat served nothing.
    day: DaysCaloriesShown | undefined;
    calorieTargetField: CalorieTargetFieldValues;
    morningShareSlider: MorningShareSliderValues;
    wetFoodGroup: WetFoodGroupValues;
    pelletsGroup: PelletsGroupValues;
    onRename: (name: string) => void;
    onSetMeasuredWeight: (text: string) => void;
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

    const { guideCalories, target } = calorieSuggestionsOf(cat, catalog);
    const meals = mealsServed(cat, catalog);
    const forEachFoodGroup: FoodGroupValues = {
        foodsCalories: caloriesOfEachFood(cat, catalog),
        guideCalories,
        onChooseColumn: (foodId, value) => changeUnlessRefused(onChange, chooseColumn(cat, catalog, foodId, value)),
        onChooseServingTime: (foodId, value) => {
            const servingTime = servingTimeIn(value);
            if (servingTime !== undefined) {
                onChange(chooseServingTime(cat, foodId, servingTime));
            }
        },
    };

    return {
        heading: cat.name.trim() === '' ? 'Unnamed' : cat.name,
        meals,
        day: daysCaloriesAgainstTarget(meals.ration, cat.calorieTarget),
        calorieTargetField: {
            calorieTarget: cat.calorieTarget,
            suggestion: target,
            onChange: (text) =>
                changeUnlessTextRefused(onChange, calorieTargetIn(text), (kcal) => withCalorieTarget(cat, kcal)),
            onUseSuggestion: () => {
                if (target.status === 'suggested') {
                    onChange(withCalorieTarget(cat, target.kcal));
                }
            },
        },
        morningShareSlider: {
            morningShare: cat.morningShare,
            ends: morningShareEnds(cat),
            isDisabled: !isSplitByMorningShare(cat),
            onChange: (value) =>
                changeUnlessTextRefused(onChange, morningShareIn(value), (morningShare) => ({ ...cat, morningShare })),
        },
        pelletsGroup: {
            ...forEachFoodGroup,
            pellets: pelletsShown(cat, catalog),
            pelletsToAdd: foodsOfferedToAdd(cat, catalog, 'pellets'),
            onAddPellets: (value) => changeUnlessRefused(onChange, addOfferedPellets(cat, catalog, value)),
            onRemovePellets: (foodId) => onChange(removePellets(cat, foodId)),
            onSetDailyGrams: (foodId, text) =>
                changeUnlessTextRefused(onChange, dailyGramsIn(text), (dailyGrams) =>
                    withDailyGrams(cat, foodId, dailyGrams),
                ),
            onSetPercentOfTarget: (foodId, text) =>
                changeUnlessTextRefused(onChange, percentOfTargetIn(text), (percent) =>
                    withPercentOfTarget(cat, catalog, foodId, percent),
                ),
        },
        wetFoodGroup: {
            ...forEachFoodGroup,
            wetFoods: wetFoodsShown(cat, catalog),
            isCanStepLineShown: isCanStepLineShown(cat),
            wetFoodsToAdd: foodsOfferedToAdd(cat, catalog, 'wet'),
            onAddWetFood: (value) => changeUnlessRefused(onChange, addOfferedWetFood(cat, catalog, value)),
            onRemoveWetFood: (foodId) => onChange(removeWetFood(cat, foodId)),
            onStepCans,
        },
        onRename: (name) => onChange({ ...cat, name }),
        onSetMeasuredWeight: (text) =>
            changeUnlessTextRefused(onChange, measuredWeightIn(text), (lb) => withMeasuredWeight(cat, lb)),
    };
}
