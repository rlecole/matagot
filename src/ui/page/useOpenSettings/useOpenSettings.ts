import { useEffect, useState } from 'react';
import { problemOnceReported } from '@/ui/common/problemOnceReported';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { type SavedSettings, UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import { openSettings } from '@/use-cases/settings/openSettings';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';

const UNEXPECTED = 'The Settings file could not be opened. Try again.';

type Opening =
    | { readonly kind: 'opening' }
    // No file yet: the Owner may start from the empty Settings file given.
    | { readonly kind: 'none'; readonly empty: SavedSettings }
    // Reported to the Owner, and never written over: nothing is drawn that could save.
    | { readonly kind: 'unreadable'; readonly reason: string }
    | { readonly kind: 'failed'; readonly problem: string }
    | { readonly kind: 'opened'; readonly saved: SavedSettings }
    // Several Settings files exist: the one used was last changed at modifiedAt.
    | { readonly kind: 'oneOfSeveral'; readonly saved: SavedSettings; readonly modifiedAt: Date };

const problemOf = (error: unknown): Opening => {
    if (error instanceof UnreadableSettingsFile) {
        return { kind: 'unreadable', reason: error.message };
    }
    return { kind: 'failed', problem: problemOnceReported(error, UNEXPECTED) };
};

const openedFrom = async (store: SettingsStore, catalog: FoodCatalog): Promise<Opening> => {
    const { saved, stored } = await openSettings(store, catalog);
    if (stored.kind === 'none') {
        return { kind: 'none', empty: saved };
    }
    return stored.isOneOfSeveral
        ? { kind: 'oneOfSeveral', saved, modifiedAt: stored.modifiedAt }
        : { kind: 'opened', saved };
};

const showWhenOpened = (opening: Promise<Opening>, setOpening: (opening: Opening) => void): void => {
    void opening.then(setOpening, (error: unknown) => setOpening(problemOf(error)));
};

// Opens the Settings file once the Owner is signed in. The file is created at the first Save, never here.
export const useOpenSettings = (store: SettingsStore, catalog: FoodCatalog, signInAgain: () => Promise<void>) => {
    const [opening, setOpening] = useState<Opening>({ kind: 'opening' });

    useEffect(() => {
        showWhenOpened(openedFrom(store, catalog), setOpening);
    }, [store, catalog]);

    const handleStartEmpty = () => {
        if (opening.kind === 'none') {
            setOpening({ kind: 'opened', saved: opening.empty });
        }
    };

    const handleSignInAndRetry = () => {
        setOpening({ kind: 'opening' });
        showWhenOpened(
            signInAgain().then(() => openedFrom(store, catalog)),
            setOpening,
        );
    };

    return { opening, handleStartEmpty, handleSignInAndRetry };
};
