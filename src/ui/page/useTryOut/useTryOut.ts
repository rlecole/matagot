import { useState } from 'react';
import { stepCans } from '@/domain/cans';
import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { catToAdd } from '@/domain/newCat';
import type { Meal } from '@/domain/servedAt';
import { addCat, changeCat, removeCat, type SettingsFile } from '@/domain/settingsFile';
import { isTryOut } from '@/domain/tryOut';
import { saveSettings } from '@/use-cases/settings/saveSettings';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { StepDirection } from '@/domain/stepDirection';

export interface SavedSettings {
    readonly settingsFile: SettingsFile;
    // None until the Settings file is first saved.
    readonly revision: string | undefined;
}

// What the Owner changes is a try-out: shown at once, kept apart from the saved Settings until Save.
export const useTryOut = (store: SettingsStore, opened: SavedSettings, catalog: FoodCatalog) => {
    const [saved, setSaved] = useState(opened);
    const [tryOut, setTryOut] = useState(opened.settingsFile);
    const [isSaving, setIsSaving] = useState(false);

    const handleStepCans = (catId: string, foodId: string, meal: Meal, direction: StepDirection) => {
        setTryOut((shown) => changeCat(shown, catId, (cat) => stepCans(cat, foodId, meal, direction)));
    };

    const handleChange = (changed: Cat) => {
        setTryOut((shown) => changeCat(shown, changed.id, () => changed));
    };

    const handleAddCat = (): Cat => {
        const added = catToAdd(tryOut, catalog);
        setTryOut((shown) => addCat(shown, added));
        return added;
    };

    const handleRemoveCat = (catId: string) => {
        setTryOut((shown) => removeCat(shown, catId));
    };

    const handleCancel = () => {
        setTryOut(saved.settingsFile);
    };

    const handleSave = () => {
        const settingsFile = tryOut;
        setIsSaving(true);
        saveSettings(store, settingsFile, saved.revision)
            .then(
                (revision) => setSaved({ settingsFile, revision }),
                // TODO: tell the Owner why the Save failed, and load the latest Settings on a conflict (#36)
                () => undefined,
            )
            .finally(() => setIsSaving(false));
    };

    return {
        settingsFile: tryOut,
        isTryOut: isTryOut(tryOut, saved.settingsFile),
        isSaving,
        handleStepCans,
        handleChange,
        handleAddCat,
        handleRemoveCat,
        handleCancel,
        handleSave,
    };
};
