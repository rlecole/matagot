import type { Cat } from '@/domain/cat';
import { activityLevelsOffered, referenceWeightsOffered } from '@/domain/choicesOffered';
import { DomainError } from '@/domain/domainError';
import { ACTIVITY_LEVELS } from '@/domain/food';
import type { FoodCatalog } from '@/domain/foodCatalog';
import type { NoProgram } from '@/domain/noProgram';
import { stepPortionSize } from '@/domain/portionSize';
import type { Ration } from '@/domain/ration';
import { readRation } from '@/domain/readRation';

interface SettingsScreen {
    ration: Ration | NoProgram;
    referenceWeights: readonly number[];
    activityLevels: readonly Cat['activityLevel'][];
    handleStepPortionSize: (direction: 'up' | 'down') => void;
    handleRename: (name: string) => void;
    // Each takes the value of the list it comes from.
    handleChooseReferenceWeight: (value: string) => void;
    handleChooseActivityLevel: (value: string) => void;
}

// A Cat whose food left the Food catalog is offered nothing new: its card already shows the error.
const offeredOrNone = <T>(choices: () => readonly T[]): readonly T[] => {
    try {
        return choices();
    } catch (error: unknown) {
        if (error instanceof DomainError) {
            return [];
        }
        throw error;
    }
};

// The value the Cat has is listed even when it no longer fits, so the list shows what is set.
const withCurrent = <T>(offered: readonly T[], current: T, order: (one: T, other: T) => number): readonly T[] =>
    offered.includes(current) ? offered : [...offered, current].toSorted(order);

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
            (one, other) => ACTIVITY_LEVELS.indexOf(one) - ACTIVITY_LEVELS.indexOf(other),
        ),
        handleStepPortionSize: (direction) => onChange(stepPortionSize(cat, direction)),
        handleRename: (name) => onChange({ ...cat, name }),
        handleChooseReferenceWeight: (value) => onChange({ ...cat, referenceWeightLb: Number(value) }),
        handleChooseActivityLevel: (value) => {
            const level = ACTIVITY_LEVELS.find((one) => one === value);
            if (level !== undefined) {
                onChange({ ...cat, activityLevel: level });
            }
        },
    };
}
