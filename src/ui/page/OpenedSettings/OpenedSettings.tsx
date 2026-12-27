import type { ReactNode } from 'react';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import { formatLongDate } from '@/ui/common/formatLongDate';
import { Notice } from '@/ui/common/Notice/Notice';
import { useOpenSettings } from '../useOpenSettings/useOpenSettings';
import type { SavedSettings } from '../useTryOut/useTryOut';

interface Props {
    store: SettingsStore;
    signInAgain: () => Promise<void>;
    screens: (saved: SavedSettings) => ReactNode;
}

export function OpenedSettings({ store, signInAgain, screens }: Props) {
    const { opening, handleStartEmpty, handleSignInAndRetry } = useOpenSettings(store, signInAgain);

    switch (opening.kind) {
        case 'opening':
            return <p role="status">Opening the Settings file…</p>;
        case 'none':
            return (
                <Notice>
                    <p>No Settings file was found in your Drive.</p>
                    <button type="button" onClick={handleStartEmpty}>
                        Start empty
                    </button>
                </Notice>
            );
        case 'unreadable':
            return (
                <Notice>
                    <p>
                        The Settings file in your Drive cannot be read. Fix it there, or bring back an earlier version
                        from its version history, then reload the page.
                    </p>
                </Notice>
            );
        case 'failed':
            return (
                <Notice>
                    <p>{opening.problem}</p>
                    <button type="button" onClick={handleSignInAndRetry}>
                        Sign in and try again
                    </button>
                </Notice>
            );
        case 'opened':
            return (
                <>
                    {opening.severalModifiedAt !== undefined && (
                        <Notice>
                            <p>
                                Several Settings files are in your Drive. The page uses the one last changed on{' '}
                                {formatLongDate(opening.severalModifiedAt)}: remove the others.
                            </p>
                        </Notice>
                    )}
                    {screens(opening.saved)}
                </>
            );
    }
}
