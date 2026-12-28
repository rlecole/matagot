import { useEffect } from 'react';
import { type CalorieSuggestions, calorieSuggestionsOf } from '@/domain/calorieSuggestions';
import { changeCalorieTarget } from '@/domain/calorieTarget';
import { type CanStep, stepCans } from '@/domain/cans';
import type { Cat } from '@/domain/cat';
import { activityLevelsOffered, foodsOfferedToAdd, referenceWeightsOffered } from '@/domain/choicesOffered';
import { activityLevelOf, byActivityLevel, offeredOrNone, withCurrent } from '@/domain/choicesShown';
import type { Food } from '@/domain/food';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { mealsServed, type MealsServed } from '@/domain/mealsServed';
import { changeMeasuredWeight } from '@/domain/measuredWeight';
import { type MorningShareEnds, morningShareEnds, morningShareOf } from '@/domain/morningShare';
import { addOfferedPellets, changeDailyGrams, type PelletsShown, pelletsShown, removePellets } from '@/domain/pellets';
import { addOfferedWetFood, chooseColumn, removeWetFood, type WetFoodShown, wetFoodsShown } from '@/domain/wetFoods';

export interface SettingsScreenValues {
    // Never empty, so the screen always has a title.
    heading: string;
    meals: MealsServed;
    calorieSuggestions: CalorieSuggestions;
    referenceWeights: readonly number[];
    activityLevels: readonly Cat['activityLevel'][];
    pellets: readonly PelletsShown[];
    pelletsToAdd: readonly Food[];
    morningShareEnds: MorningShareEnds;
    wetFoods: readonly WetFoodShown[];
    wetFoodsToAdd: readonly Food[];
    // Copies the Suggested calorie target into the Calorie target as a Try-out.
    handleUseCalorieSuggestion: () => void;
    handleSetMeasuredWeight: (text: string) => void;
    handleSetCalorieTarget: (text: string) => void;
    handleRename: (name: string) => void;
    // Each takes the value of the list it comes from.
    handleChooseReferenceWeight: (value: string) => void;
    handleChooseActivityLevel: (value: string) => void;
    handleAddPellets: (value: string) => void;
    handleRemovePellets: (foodId: string) => void;
    handleSetDailyGrams: (foodId: string, text: string) => void;
    handleSetMorningShare: (value: string) => void;
    handleAddWetFood: (value: string) => void;
    handleRemoveWetFood: (foodId: string) => void;
    handleChooseColumn: (foodId: string, value: string) => void;
    handleStepCans: (step: CanStep) => void;
}

// A change the rule refuses (a food not offered, a column the guide does not name, grams that are not whole) leaves
// the Cat as it is.
const changeUnlessRefused = (onChange: (cat: Cat) => void, changed: Cat | undefined): void => {
    if (changed !== undefined) {
        onChange(changed);
    }
};

export function useSettingsScreen(cat: Cat, catalog: FoodCatalog, onChange: (cat: Cat) => void): SettingsScreenValues {
    // The home screen may be scrolled down to the Cat's card; its settings start at the top.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [cat.id]);

    const calorieSuggestions = calorieSuggestionsOf(cat, catalog);

    return {
        heading: cat.name.trim() === '' ? 'Unnamed' : cat.name,
        meals: mealsServed(cat, catalog),
        calorieSuggestions,
        referenceWeights: withCurrent(
            offeredOrNone(() => referenceWeightsOffered(cat, catalog)),
            cat.referenceWeightLb,
            (one, other) => one - other,
        ),
        activityLevels: withCurrent(
            offeredOrNone(() => activityLevelsOffered(cat, catalog)),
            cat.activityLevel,
            byActivityLevel,
        ),
        pellets: pelletsShown(cat, catalog),
        pelletsToAdd: offeredOrNone(() => foodsOfferedToAdd(cat, catalog, 'pellets')),
        morningShareEnds: morningShareEnds(cat),
        wetFoods: wetFoodsShown(cat, catalog),
        wetFoodsToAdd: offeredOrNone(() => foodsOfferedToAdd(cat, catalog, 'wet')),
        handleUseCalorieSuggestion: () => {
            const { target } = calorieSuggestions;
            if (target.status === 'suggested') {
                onChange({ ...cat, calorieTarget: target.kcal });
            }
        },
        handleSetMeasuredWeight: (text) => changeUnlessRefused(onChange, changeMeasuredWeight(cat, text)),
        handleSetCalorieTarget: (text) => changeUnlessRefused(onChange, changeCalorieTarget(cat, text)),
        handleRename: (name) => onChange({ ...cat, name }),
        handleChooseReferenceWeight: (value) => onChange({ ...cat, referenceWeightLb: Number(value) }),
        handleChooseActivityLevel: (value) => {
            const level = activityLevelOf(value);
            if (level !== undefined) {
                onChange({ ...cat, activityLevel: level });
            }
        },
        handleAddPellets: (value) => changeUnlessRefused(onChange, addOfferedPellets(cat, catalog, value)),
        handleRemovePellets: (foodId) => onChange(removePellets(cat, foodId)),
        handleSetDailyGrams: (foodId, text) => changeUnlessRefused(onChange, changeDailyGrams(cat, foodId, text)),
        handleSetMorningShare: (value) => {
            const morningShare = morningShareOf(value);
            if (morningShare !== undefined) {
                onChange({ ...cat, morningShare });
            }
        },
        handleAddWetFood: (value) => changeUnlessRefused(onChange, addOfferedWetFood(cat, catalog, value)),
        handleRemoveWetFood: (foodId) => onChange(removeWetFood(cat, foodId)),
        handleChooseColumn: (foodId, value) => changeUnlessRefused(onChange, chooseColumn(cat, catalog, foodId, value)),
        handleStepCans: (step) => onChange(stepCans(cat, step, catalog)),
    };
}
