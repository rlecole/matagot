import { useState } from 'react';
import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { problemOnceReported } from '@/ui/common/problemOnceReported';
import { catToAdd, changeCatInTryOut, stepCansInTryOut } from '@/domain/cat/newCat';
import { addCat, removeCat, type SavedSettings, UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import { isTryOut } from '@/domain/settingsFile/tryOut';
import { SettingsConflict, saveSettings } from '@/use-cases/settings/saveSettings';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';

const UNEXPECTED = 'The Save failed. Try again.';

// What the Owner changes is a try-out: shown at once, kept apart from the saved Settings until Save.
export const useTryOut = (
    store: SettingsStore,
    opened: SavedSettings,
    catalog: FoodCatalog,
    signInAgain: () => Promise<void>,
) => {
    const [saved, setSaved] = useState(opened);
    const [tryOut, setTryOut] = useState(opened.settingsFile);
    const [isSaving, setIsSaving] = useState(false);
    const [problem, setProblem] = useState<string>();
    const [isChangedElsewhere, setIsChangedElsewhere] = useState(false);
    const [unreadableReason, setUnreadableReason] = useState<string>();

    const handleStepCans = (catId: string, step: CanStep) => {
        setTryOut((shown) => stepCansInTryOut(shown, saved.settingsFile, catId, step, catalog));
    };

    const handleChange = (changed: Cat) => {
        setTryOut((shown) => changeCatInTryOut(shown, saved.settingsFile, changed, catalog));
    };

    const handleAddCat = (): Cat => {
        const added = catToAdd(tryOut, saved.settingsFile);
        setTryOut(addCat(tryOut, added));
        return added;
    };

    const handleRemoveCat = (catId: string) => {
        setTryOut((shown) => removeCat(shown, catId));
    };

    const handleCancel = () => {
        setTryOut(saved.settingsFile);
        setProblem(undefined);
    };

    // Refused as changed elsewhere, the latest Settings replace the try-out, so the Owner redoes the change on
    // them; when they cannot be read, nothing is left to save. Any other failure keeps the try-out on screen,
    // for the Owner to sign in again and save it.
    const handleFailure = (error: unknown) => {
        if (error instanceof UnreadableSettingsFile) {
            setUnreadableReason(error.message);
        } else if (error instanceof SettingsConflict) {
            setSaved(error.latest);
            setTryOut(error.latest.settingsFile);
            setIsChangedElsewhere(true);
        } else {
            setProblem(problemOnceReported(error, UNEXPECTED));
        }
    };

    const save = (before: Promise<void>) => {
        const settingsFile = tryOut;
        setIsSaving(true);
        setProblem(undefined);
        setIsChangedElsewhere(false);
        void before
            .then(() => saveSettings(store, catalog, settingsFile, saved.revision))
            .then((revision) => setSaved({ settingsFile, revision }), handleFailure)
            .finally(() => setIsSaving(false));
    };

    const handleSave = () => {
        save(Promise.resolve());
    };

    const handleSignInAndSave = () => {
        save(signInAgain());
    };

    return {
        settingsFile: tryOut,
        isTryOut: isTryOut(tryOut, saved.settingsFile),
        isChangedElsewhere,
        // What is wrong in the Settings file a refused Save found; none while nothing is.
        unreadableReason,
        handleStepCans,
        handleChange,
        handleAddCat,
        handleRemoveCat,
        // What the bar takes, under the names of its props.
        unsavedBar: {
            isSaving,
            problem,
            onCancel: handleCancel,
            onSave: handleSave,
            onSignInAndSave: handleSignInAndSave,
        },
    };
};
