import { useState } from 'react';
import { stepCans } from '@/domain/cans';
import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { DomainError } from '@/domain/domainError';
import { catToAdd } from '@/domain/newCat';
import type { Meal } from '@/domain/servedAt';
import { addCat, changeCat, removeCat, type SavedSettings, UnreadableSettingsFile } from '@/domain/settingsFile';
import { isTryOut } from '@/domain/tryOut';
import { SettingsConflict, saveSettings } from '@/use-cases/settings/saveSettings';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { StepDirection } from '@/domain/stepDirection';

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
    const [isUnreadable, setIsUnreadable] = useState(false);

    const handleStepCans = (catId: string, foodId: string, meal: Meal, direction: StepDirection) => {
        setTryOut((shown) => changeCat(shown, catId, (cat) => stepCans(cat, foodId, meal, direction)));
    };

    const handleChange = (changed: Cat) => {
        setTryOut((shown) => changeCat(shown, changed.id, () => changed));
    };

    const handleAddCat = (): Cat => {
        const added = catToAdd(tryOut, catalog);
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
            setIsUnreadable(true);
        } else if (error instanceof SettingsConflict) {
            setSaved(error.latest);
            setTryOut(error.latest.settingsFile);
            setIsChangedElsewhere(true);
        } else {
            setProblem(error instanceof DomainError ? error.message : UNEXPECTED);
        }
    };

    const save = (before: Promise<void>) => {
        const settingsFile = tryOut;
        setIsSaving(true);
        setProblem(undefined);
        setIsChangedElsewhere(false);
        void before
            .then(() => saveSettings(store, settingsFile, saved.revision))
            .then((revision) => setSaved({ settingsFile, revision }), handleFailure)
            .finally(() => setIsSaving(false));
    };

    const handleSave = () => {
        save(Promise.resolve());
    };

    // Google opens its window only from a tap: the sign-in starts before any await.
    const handleSignInAndSave = () => {
        save(signInAgain());
    };

    return {
        settingsFile: tryOut,
        isTryOut: isTryOut(tryOut, saved.settingsFile),
        isSaving,
        problem,
        isChangedElsewhere,
        isUnreadable,
        handleStepCans,
        handleChange,
        handleAddCat,
        handleRemoveCat,
        handleCancel,
        handleSave,
        handleSignInAndSave,
    };
};
