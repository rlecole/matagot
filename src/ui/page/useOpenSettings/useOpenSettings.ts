import { useEffect, useState } from 'react';
import { DomainError } from '@/domain/domainError';
import { UnreadableSettingsFile } from '@/domain/settingsFile';
import { openSettings } from '@/use-cases/settings/openSettings';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { SavedSettings } from '../useTryOut/useTryOut';

const UNEXPECTED = 'The Settings file could not be opened. Try again.';

type Opening =
    | { readonly kind: 'opening' }
    // No file yet: the Owner may start from the empty Settings file given.
    | { readonly kind: 'none'; readonly empty: SavedSettings }
    // Reported to the Owner, and never written over: nothing is drawn that could save.
    | { readonly kind: 'unreadable' }
    | { readonly kind: 'failed'; readonly problem: string }
    // severalModifiedAt: when several Settings files exist, the time of the one used.
    | { readonly kind: 'opened'; readonly saved: SavedSettings; readonly severalModifiedAt: Date | undefined };

const problemOf = (error: unknown): Opening => {
    if (error instanceof UnreadableSettingsFile) {
        return { kind: 'unreadable' };
    }
    return { kind: 'failed', problem: error instanceof DomainError ? error.message : UNEXPECTED };
};

const openedFrom = async (store: SettingsStore): Promise<Opening> => {
    const opened = await openSettings(store);
    if (opened.kind === 'none') {
        return { kind: 'none', empty: { settingsFile: opened.settingsFile, revision: undefined } };
    }
    return {
        kind: 'opened',
        saved: { settingsFile: opened.settingsFile, revision: opened.revision },
        severalModifiedAt: opened.isOneOfSeveral ? opened.modifiedAt : undefined,
    };
};

// Opens the Settings file once the Owner is signed in. The file is created at the first Save, never here.
export const useOpenSettings = (store: SettingsStore, signInAgain: () => Promise<void>) => {
    const [opening, setOpening] = useState<Opening>({ kind: 'opening' });

    useEffect(() => {
        void openedFrom(store).then(setOpening, (error: unknown) => setOpening(problemOf(error)));
    }, [store]);

    const handleStartEmpty = () => {
        if (opening.kind === 'none') {
            setOpening({ kind: 'opened', saved: opening.empty, severalModifiedAt: undefined });
        }
    };

    // Google opens its window only from a tap: the sign-in starts before any await.
    const handleSignInAndRetry = () => {
        setOpening({ kind: 'opening' });
        void signInAgain()
            .then(() => openedFrom(store))
            .then(setOpening, (error: unknown) => setOpening(problemOf(error)));
    };

    return { opening, handleStartEmpty, handleSignInAndRetry };
};
