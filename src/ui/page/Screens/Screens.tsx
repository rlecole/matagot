import type { ReactNode } from 'react';
import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { SavedSettings } from '@/domain/settingsFile/settingsFile';
import { Notice } from '../Notice/Notice';
import { UnreadableNotice } from '../UnreadableNotice/UnreadableNotice';
import { UnsavedBar } from '../UnsavedBar/UnsavedBar';
import { useScreens } from '../useScreens/useScreens';

interface HomeProps {
    cats: readonly Cat[];
    openSettings: (catId: string) => void;
    stepCans: (catId: string, step: CanStep) => void;
    addCat: () => void;
}

interface SettingsProps {
    cat: Cat;
    change: (cat: Cat) => void;
    stepCans: (step: CanStep) => void;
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

export function Screens({ store, opened, signInAgain, catalog, home, settings }: Props) {
    const {
        settingsFile,
        isTryOut,
        isSaving,
        problem,
        isChangedElsewhere,
        isUnreadable,
        openedCat,
        handleStepCans,
        handleChange,
        handleOpen,
        handleBack,
        handleAddAndOpenCat,
        handleRemoveAndShowHome,
        handleCancel,
        handleSave,
        handleSignInAndSave,
    } = useScreens(store, opened, catalog, signInAgain);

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
                      openSettings: handleOpen,
                      stepCans: handleStepCans,
                      addCat: handleAddAndOpenCat,
                  })
                : settings({
                      cat: openedCat,
                      change: handleChange,
                      stepCans: (step) => handleStepCans(openedCat.id, step),
                      back: handleBack,
                      remove: () => handleRemoveAndShowHome(openedCat.id),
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
