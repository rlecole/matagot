import { type ReactNode, useState } from 'react';
import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { newCat } from '@/domain/newCat';
import type { Meal } from '@/domain/servedAt';
import { unusedCatId } from '@/domain/settingsFile';
import type { StepDirection } from '@/domain/stepDirection';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { UnsavedBar } from '../UnsavedBar/UnsavedBar';
import { type SavedSettings, useTryOut } from '../useTryOut/useTryOut';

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
    catalog: FoodCatalog;
    home: (props: HomeProps) => ReactNode;
    settings: (props: SettingsProps) => ReactNode;
}

const NEW_CAT_NAME = 'New cat';

// Both screens draw the same Try-out, so leaving one for the other keeps what is not saved yet.
export function Screens({ store, opened, catalog, home, settings }: Props) {
    const {
        settingsFile,
        isTryOut,
        isSaving,
        handleStepCans,
        handleChange,
        handleAddCat,
        handleRemoveCat,
        handleCancel,
        handleSave,
    } = useTryOut(store, opened);
    const [openedId, setOpenedId] = useState<string>();
    const openedCat = settingsFile.cats.find(({ id }) => id === openedId);

    const addCat = () => {
        const added = newCat({ id: unusedCatId(settingsFile), name: NEW_CAT_NAME }, catalog);
        handleAddCat(added);
        setOpenedId(added.id);
    };

    // Home is shown once the Cat is gone, and stays shown if Cancel brings the Cat back.
    const removeCat = (catId: string) => {
        handleRemoveCat(catId);
        setOpenedId(undefined);
    };

    return (
        <>
            {openedCat === undefined
                ? home({ cats: settingsFile.cats, openSettings: setOpenedId, stepCans: handleStepCans, addCat })
                : settings({
                      cat: openedCat,
                      change: handleChange,
                      back: () => setOpenedId(undefined),
                      remove: () => removeCat(openedCat.id),
                  })}
            {isTryOut && <UnsavedBar isSaving={isSaving} onCancel={handleCancel} onSave={handleSave} />}
        </>
    );
}
