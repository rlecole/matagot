import { useState } from 'react';
import { stepCans } from '@/domain/cans';
import type { Meal } from '@/domain/servedAt';
import { changeCat, type SettingsFile } from '@/domain/settingsFile';
import { isTryOut } from '@/domain/tryOut';

export interface SavedSettings {
    readonly settingsFile: SettingsFile;
    // None until the Settings file is first saved.
    readonly revision: string | undefined;
}

// What the Owner changes is a try-out: shown at once, kept apart from the saved Settings until Save.
export const useTryOut = (opened: SavedSettings) => {
    const [saved] = useState(opened);
    const [tryOut, setTryOut] = useState(opened.settingsFile);

    const handleStepCans = (catId: string, foodId: string, meal: Meal, direction: 'up' | 'down') => {
        setTryOut((shown) => changeCat(shown, catId, (cat) => stepCans(cat, foodId, meal, direction)));
    };

    const handleCancel = () => {
        setTryOut(saved.settingsFile);
    };

    return { settingsFile: tryOut, isTryOut: isTryOut(tryOut, saved.settingsFile), handleStepCans, handleCancel };
};
