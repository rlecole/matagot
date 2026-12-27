import { useEffect, useState } from 'react';
import { problemToShow } from '@/domain/domainError';
import { type SavedSettings, UnreadableSettingsFile } from '@/domain/settingsFile';
import { openSettings } from '@/use-cases/settings/openSettings';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';

const UNEXPECTED = 'The Settings file could not be opened. Try again.';

type Opening =
    | { readonly kind: 'opening' }
    // No file yet: the Owner may start from the empty Settings file given.
    | { readonly kind: 'none'; readonly empty: SavedSettings }
    // Reported to the Owner, and never written over: nothing is drawn that could save.
    | { readonly kind: 'unreadable' }
    | { readonly kind: 'failed'; readonly problem: string }
    | { readonly kind: 'opened'; readonly saved: SavedSettings }
    // Several Settings files exist: the one used was last changed at modifiedAt.
    | { readonly kind: 'oneOfSeveral'; readonly saved: SavedSettings; readonly modifiedAt: Date };

const problemOf = (error: unknown): Opening => {
    if (error instanceof UnreadableSettingsFile) {
        return { kind: 'unreadable' };
    }
    return { kind: 'failed', problem: problemToShow(error, UNEXPECTED) };
};

const openedFrom = async (store: SettingsStore): Promise<Opening> => {
    const opened = await openSettings(store);
    if (opened.kind === 'none') {
        return { kind: 'none', empty: { settingsFile: opened.settingsFile, revision: opened.revision } };
    }
    const saved = { settingsFile: opened.settingsFile, revision: opened.revision };
    return opened.isOneOfSeveral
        ? { kind: 'oneOfSeveral', saved, modifiedAt: opened.modifiedAt }
        : { kind: 'opened', saved };
};

// Opens the Settings file once the Owner is signed in. The file is created at the first Save, never here.
export const useOpenSettings = (store: SettingsStore, signInAgain: () => Promise<void>) => {
    const [opening, setOpening] = useState<Opening>({ kind: 'opening' });

    useEffect(() => {
        void openedFrom(store).then(setOpening, (error: unknown) => setOpening(problemOf(error)));
    }, [store]);

    const handleStartEmpty = () => {
        if (opening.kind === 'none') {
            setOpening({ kind: 'opened', saved: opening.empty });
        }
    };

    const handleSignInAndRetry = () => {
        setOpening({ kind: 'opening' });
        void signInAgain()
            .then(() => openedFrom(store))
            .then(setOpening, (error: unknown) => setOpening(problemOf(error)));
    };

    return { opening, handleStartEmpty, handleSignInAndRetry };
};
