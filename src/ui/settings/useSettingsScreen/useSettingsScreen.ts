import type { Cat } from '@/domain/cat';
import { activityLevelsOffered, referenceWeightsOffered } from '@/domain/choicesOffered';
import { activityLevelOf, byActivityLevel, offeredOrNone, withCurrent } from '@/domain/choicesShown';
import type { FoodCatalog } from '@/domain/foodCatalog';
import type { NoProgram } from '@/domain/noProgram';
import { stepPortionSize } from '@/domain/portionSize';
import type { Ration } from '@/domain/ration';
import { readRation } from '@/domain/readRation';
import type { StepDirection } from '@/domain/stepDirection';

interface SettingsScreen {
    ration: Ration | NoProgram;
    referenceWeights: readonly number[];
    activityLevels: readonly Cat['activityLevel'][];
    handleStepPortionSize: (direction: StepDirection) => void;
    handleRename: (name: string) => void;
    // Each takes the value of the list it comes from.
    handleChooseReferenceWeight: (value: string) => void;
    handleChooseActivityLevel: (value: string) => void;
}

export function useSettingsScreen(cat: Cat, catalog: FoodCatalog, onChange: (cat: Cat) => void): SettingsScreen {
    return {
        ration: readRation(cat, catalog),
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
