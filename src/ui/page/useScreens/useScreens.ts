import { useState } from 'react';
import type { CanStep } from '@/domain/cat/cans';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import type { SavedSettings } from '@/domain/settingsFile/settingsFile';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { useTryOut } from '../useTryOut/useTryOut';

// Both screens draw the same Try-out, so leaving one for the other keeps what is not saved yet.
export const useScreens = (
    store: SettingsStore,
    opened: SavedSettings,
    catalog: FoodCatalog,
    signInAgain: () => Promise<void>,
) => {
    const tryOut = useTryOut(store, opened, catalog, signInAgain);
    const [openedId, setOpenedId] = useState<string>();
    const { cats } = tryOut.settingsFile;
    const openedCat = cats.find(({ id }) => id === openedId);

    return {
        isTryOut: tryOut.isTryOut,
        isChangedElsewhere: tryOut.isChangedElsewhere,
        unreadableReason: tryOut.unreadableReason,
        unsavedBar: tryOut.unsavedBar,
        // What each screen takes, under the names of its props.
        homeScreen: {
            cats,
            onEdit: (catId: string) => setOpenedId(catId),
            onStepCans: tryOut.handleStepCans,
            onAddCat: () => setOpenedId(tryOut.handleAddCat().id),
        },
        // None while the home screen is shown, and when the opened Cat is gone.
        settingsScreen: openedCat && {
            cat: openedCat,
            onChange: tryOut.handleChange,
            onStepCans: (step: CanStep) => tryOut.handleStepCans(openedCat.id, step),
            onBack: () => setOpenedId(undefined),
            // Home is shown once the Cat is gone, and stays shown if Cancel brings the Cat back.
            onRemove: () => {
                tryOut.handleRemoveCat(openedCat.id);
                setOpenedId(undefined);
            },
        },
    };
};
