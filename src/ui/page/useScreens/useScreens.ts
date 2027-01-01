import { useState } from 'react';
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
    // Adding or removing a Cat also changes the screen shown, so the screens get both only through this hook.
    const { handleAddCat, handleRemoveCat, ...tryOut } = useTryOut(store, opened, catalog, signInAgain);
    const [openedId, setOpenedId] = useState<string>();

    return {
        ...tryOut,
        // None while the home screen is shown, and when the opened Cat is gone.
        openedCat: tryOut.settingsFile.cats.find(({ id }) => id === openedId),
        handleOpen: (catId: string) => setOpenedId(catId),
        handleBack: () => setOpenedId(undefined),
        handleAddAndOpenCat: () => setOpenedId(handleAddCat().id),
        // Home is shown once the Cat is gone, and stays shown if Cancel brings the Cat back.
        handleRemoveAndShowHome: (catId: string) => {
            handleRemoveCat(catId);
            setOpenedId(undefined);
        },
    };
};
