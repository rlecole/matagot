import { useState } from 'react';
import type { FoodCatalog } from '@/domain/foodCatalog';
import type { SavedSettings } from '@/domain/settingsFile';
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

    return {
        ...tryOut,
        // None while the home screen is shown, and when the opened Cat is gone.
        openedCat: tryOut.settingsFile.cats.find(({ id }) => id === openedId),
        handleOpen: (catId: string) => setOpenedId(catId),
        handleBack: () => setOpenedId(undefined),
        handleAddAndOpenCat: () => setOpenedId(tryOut.handleAddCat().id),
        // Home is shown once the Cat is gone, and stays shown if Cancel brings the Cat back.
        handleRemoveAndShowHome: (catId: string) => {
            tryOut.handleRemoveCat(catId);
            setOpenedId(undefined);
        },
    };
};
