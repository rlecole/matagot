import { useEffect } from 'react';
import type { Cat } from '@/domain/cat';
import { activityLevelsOffered, foodsOfferedToAdd, referenceWeightsOffered } from '@/domain/choicesOffered';
import { activityLevelOf, byActivityLevel, offeredOrNone, withCurrent } from '@/domain/choicesShown';
import type { Food } from '@/domain/food';
import { foodNameIn, type FoodCatalog } from '@/domain/foodCatalog';
import { mealsServed, type MealsServed } from '@/domain/mealsServed';
import { morningShareEnds } from '@/domain/morningShare';
import { stepPortionSize } from '@/domain/portionSize';
import { addPellets, removePellets, type ShareShown, sharesShown, stepShare } from '@/domain/shares';
import type { StepDirection } from '@/domain/stepDirection';

export interface SettingsScreenValues {
    // Never empty, so the screen always has a title.
    heading: string;
    meals: MealsServed;
    referenceWeights: readonly number[];
    activityLevels: readonly Cat['activityLevel'][];
    pellets: readonly (ShareShown & { name: string })[];
    pelletsToAdd: readonly Food[];
    morningShareEnds: ReturnType<typeof morningShareEnds>;
    handleStepPortionSize: (direction: StepDirection) => void;
    handleRename: (name: string) => void;
    // Each takes the value of the list it comes from.
    handleChooseReferenceWeight: (value: string) => void;
    handleChooseActivityLevel: (value: string) => void;
    handleAddPellets: (value: string) => void;
    handleRemovePellets: (foodId: string) => void;
    handleStepShare: (foodId: string, direction: StepDirection) => void;
    handleSetMorningShare: (value: string) => void;
}

export function useSettingsScreen(cat: Cat, catalog: FoodCatalog, onChange: (cat: Cat) => void): SettingsScreenValues {
    // The home screen may be scrolled down to the Cat's card; its settings start at the top.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [cat.id]);

    const pelletsToAdd = foodsOfferedToAdd(cat, catalog, 'pellets');

    return {
        heading: cat.name.trim() === '' ? 'Unnamed' : cat.name,
        meals: mealsServed(cat, catalog),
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
        pellets: sharesShown(cat).map((shown) => ({ ...shown, name: foodNameIn(catalog, shown.foodId) })),
        pelletsToAdd,
        morningShareEnds: morningShareEnds(cat),
        handleStepPortionSize: (direction) => onChange(stepPortionSize(cat, direction)),
        handleRename: (name) => onChange({ ...cat, name }),
        handleChooseReferenceWeight: (value) => onChange({ ...cat, referenceWeightLb: Number(value) }),
        handleChooseActivityLevel: (value) => {
            const level = activityLevelOf(value);
            if (level !== undefined) {
                onChange({ ...cat, activityLevel: level });
            }
        },
        handleAddPellets: (value) => {
            if (pelletsToAdd.some(({ id }) => id === value)) {
                onChange(addPellets(cat, value));
            }
        },
        handleRemovePellets: (foodId) => onChange(removePellets(cat, foodId)),
        handleStepShare: (foodId, direction) => onChange(stepShare(cat, foodId, direction)),
        handleSetMorningShare: (value) => onChange({ ...cat, morningShare: Number(value) }),
    };
}
