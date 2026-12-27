import { useEffect } from 'react';
import type { Cat } from '@/domain/cat';
import { activityLevelsOffered, referenceWeightsOffered } from '@/domain/choicesOffered';
import { activityLevelOf, byActivityLevel, offeredOrNone, withCurrent } from '@/domain/choicesShown';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { NoProgram } from '@/domain/noProgram';
import { stepPortionSize } from '@/domain/portionSize';
import { readRation } from '@/domain/readRation';
import { servedAt, type ServedAtMeal } from '@/domain/servedAt';
import type { StepDirection } from '@/domain/stepDirection';

type Meals =
    | { readonly kind: 'served'; readonly morning: ServedAtMeal; readonly evening: ServedAtMeal }
    | { readonly kind: 'no-program'; readonly foodName: string };

export interface SettingsScreenValues {
    // Never empty, so the screen always has a title.
    heading: string;
    meals: Meals;
    referenceWeights: readonly number[];
    activityLevels: readonly Cat['activityLevel'][];
    handleStepPortionSize: (direction: StepDirection) => void;
    handleRename: (name: string) => void;
    // Each takes the value of the list it comes from.
    handleChooseReferenceWeight: (value: string) => void;
    handleChooseActivityLevel: (value: string) => void;
}

const mealsOf = (cat: Cat, catalog: FoodCatalog): Meals => {
    const ration = readRation(cat, catalog);
    if (ration instanceof NoProgram) {
        return { kind: 'no-program', foodName: ration.foodName };
    }
    return { kind: 'served', morning: servedAt(ration, 'morning'), evening: servedAt(ration, 'evening') };
};

export function useSettingsScreen(cat: Cat, catalog: FoodCatalog, onChange: (cat: Cat) => void): SettingsScreenValues {
    // The home screen may be scrolled down to the Cat's card; its settings start at the top.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [cat.id]);

    return {
        heading: cat.name.trim() === '' ? 'Unnamed' : cat.name,
        meals: mealsOf(cat, catalog),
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
        handleStepPortionSize: (direction) => onChange(stepPortionSize(cat, direction)),
        handleRename: (name) => onChange({ ...cat, name }),
        handleChooseReferenceWeight: (value) => onChange({ ...cat, referenceWeightLb: Number(value) }),
        handleChooseActivityLevel: (value) => {
            const level = activityLevelOf(value);
            if (level !== undefined) {
                onChange({ ...cat, activityLevel: level });
            }
        },
    };
}
