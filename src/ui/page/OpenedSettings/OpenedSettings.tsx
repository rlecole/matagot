import type { ReactNode } from 'react';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { formatLongDate } from '@/ui/common/formatLongDate';
import type { SavedSettings } from '@/domain/settingsFile/settingsFile';
import { Notice } from '../Notice/Notice';
import { UnreadableNotice } from '../UnreadableNotice/UnreadableNotice';
import { useOpenSettings } from '../useOpenSettings/useOpenSettings';

interface Props {
    store: SettingsStore;
    catalog: FoodCatalog;
    signInAgain: () => Promise<void>;
    screens: (saved: SavedSettings) => ReactNode;
}

export function OpenedSettings({ store, catalog, signInAgain, screens }: Props) {
    const { opening, handleStartEmpty, handleSignInAndRetry } = useOpenSettings(store, catalog, signInAgain);

    switch (opening.kind) {
        case 'opening':
            return <p role="status">Opening the Settings file…</p>;
        case 'none':
            return (
                <Notice label="No Settings file">
                    <p>No Settings file was found in your Drive.</p>
                    <button type="button" onClick={handleStartEmpty}>
                        Start empty
                    </button>
                </Notice>
            );
        case 'unreadable':
            return <UnreadableNotice reason={opening.reason} />;
        case 'failed':
            return (
                <Notice label="Settings file not opened">
                    <p>{opening.problem}</p>
                    <button type="button" onClick={handleSignInAndRetry}>
                        Sign in and try again
                    </button>
                </Notice>
            );
        case 'opened':
            return screens(opening.saved);
        case 'oneOfSeveral':
            return (
                <>
                    <Notice label="Several Settings files">
                        <p>
                            Several Settings files are in your Drive. The page uses the one last changed on{' '}
                            {formatLongDate(opening.modifiedAt)}: remove the others.
                        </p>
                    </Notice>
                    {screens(opening.saved)}
                </>
            );
    }
}
