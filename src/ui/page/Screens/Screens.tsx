import { type ReactNode, useState } from 'react';
import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import type { Meal } from '@/domain/servedAt';
import type { StepDirection } from '@/domain/stepDirection';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { SavedSettings } from '@/domain/settingsFile';
import { Notice } from '../Notice/Notice';
import { UnreadableNotice } from '../UnreadableNotice/UnreadableNotice';
import { UnsavedBar } from '../UnsavedBar/UnsavedBar';
import { useTryOut } from '../useTryOut/useTryOut';

interface HomeProps {
    cats: readonly Cat[];
    openSettings: (catId: string) => void;
    stepCans: (catId: string, foodId: string, meal: Meal, direction: StepDirection) => void;
    addCat: () => void;
}

interface SettingsProps {
    cat: Cat;
    change: (cat: Cat) => void;
    back: () => void;
    remove: () => void;
}

interface Props {
    store: SettingsStore;
    opened: SavedSettings;
    signInAgain: () => Promise<void>;
    catalog: FoodCatalog;
    home: (props: HomeProps) => ReactNode;
    settings: (props: SettingsProps) => ReactNode;
}

// Both screens draw the same Try-out, so leaving one for the other keeps what is not saved yet.
export function Screens({ store, opened, signInAgain, catalog, home, settings }: Props) {
    const {
        settingsFile,
        isTryOut,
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
    } = useTryOut(store, opened, catalog, signInAgain);
    const [openedId, setOpenedId] = useState<string>();
    const openedCat = settingsFile.cats.find(({ id }) => id === openedId);

    const addAndOpenCat = () => {
        setOpenedId(handleAddCat().id);
    };

    // Home is shown once the Cat is gone, and stays shown if Cancel brings the Cat back.
    const removeAndShowHome = (catId: string) => {
        handleRemoveCat(catId);
        setOpenedId(undefined);
    };

    if (isUnreadable) {
        return <UnreadableNotice />;
    }

    return (
        <>
            {isChangedElsewhere && (
                <Notice label="Settings changed elsewhere">
                    <p>
                        The Settings changed on another device since this page opened them. They are shown as they are
                        now: make your change again.
                    </p>
                </Notice>
            )}
            {openedCat === undefined
                ? home({
                      cats: settingsFile.cats,
                      openSettings: setOpenedId,
                      stepCans: handleStepCans,
                      addCat: addAndOpenCat,
                  })
                : settings({
                      cat: openedCat,
                      change: handleChange,
                      back: () => setOpenedId(undefined),
                      remove: () => removeAndShowHome(openedCat.id),
                  })}
            {isTryOut && (
                <UnsavedBar
                    isSaving={isSaving}
                    problem={problem}
                    onCancel={handleCancel}
                    onSave={handleSave}
                    onSignInAndSave={handleSignInAndSave}
                />
            )}
        </>
    );
}
