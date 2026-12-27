import { type ReactNode, useState } from 'react';
import type { Cat } from '@/domain/cat';
import type { Meal } from '@/domain/servedAt';
import type { StepDirection } from '@/domain/stepDirection';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { UnsavedBar } from '@/ui/common/UnsavedBar/UnsavedBar';
import { type SavedSettings, useTryOut } from '../useTryOut/useTryOut';

interface HomeProps {
    cats: readonly Cat[];
    openSettings: (catId: string) => void;
    stepCans: (catId: string, foodId: string, meal: Meal, direction: StepDirection) => void;
}

interface SettingsProps {
    cat: Cat;
    change: (cat: Cat) => void;
    back: () => void;
}

interface Props {
    store: SettingsStore;
    opened: SavedSettings;
    home: (props: HomeProps) => ReactNode;
    settings: (props: SettingsProps) => ReactNode;
}

// Both screens draw the same Try-out, so leaving one for the other keeps what is not saved yet.
export function Screens({ store, opened, home, settings }: Props) {
    const { settingsFile, isTryOut, isSaving, handleStepCans, handleChange, handleCancel, handleSave } = useTryOut(
        store,
        opened,
    );
    const [openedId, setOpenedId] = useState<string>();
    const openedCat = settingsFile.cats.find(({ id }) => id === openedId);

    return (
        <>
            {openedCat === undefined
                ? home({ cats: settingsFile.cats, openSettings: setOpenedId, stepCans: handleStepCans })
                : settings({ cat: openedCat, change: handleChange, back: () => setOpenedId(undefined) })}
            {isTryOut && <UnsavedBar isSaving={isSaving} onCancel={handleCancel} onSave={handleSave} />}
        </>
    );
}
