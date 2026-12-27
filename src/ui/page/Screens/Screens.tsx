import { type ReactNode, useState } from 'react';
import type { Cat } from '@/domain/cat';
import { UnsavedBar } from '@/ui/common/UnsavedBar/UnsavedBar';
import { useTryOut } from '../useTryOut/useTryOut';

interface HomeProps {
    cats: readonly Cat[];
    openSettings: (catId: string) => void;
}

interface SettingsProps {
    cat: Cat;
    change: (cat: Cat) => void;
    back: () => void;
}

interface Props {
    savedCats: readonly Cat[];
    home: (props: HomeProps) => ReactNode;
    settings: (props: SettingsProps) => ReactNode;
}

// Both screens draw the same try-out, so leaving one for the other keeps what is not saved yet.
export function Screens({ savedCats, home, settings }: Props) {
    const { cats, isUnsaved, change, save, cancel } = useTryOut(savedCats);
    const [openedId, setOpenedId] = useState<string>();
    const opened = cats.find(({ id }) => id === openedId);

    return (
        <>
            {opened === undefined
                ? home({ cats, openSettings: setOpenedId })
                : settings({ cat: opened, change, back: () => setOpenedId(undefined) })}
            {isUnsaved && <UnsavedBar onSave={save} onCancel={cancel} />}
        </>
    );
}
