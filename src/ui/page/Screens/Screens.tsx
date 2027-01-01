import type { ReactNode } from 'react';
import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';
import type { SavedSettings } from '@/domain/settingsFile/settingsFile';
import { Notice } from '../Notice/Notice';
import { UnreadableNotice } from '../UnreadableNotice/UnreadableNotice';
import { UnsavedBar } from '../UnsavedBar/UnsavedBar';
import { useScreens } from '../useScreens/useScreens';

interface HomeProps {
    cats: readonly Cat[];
    onEdit: (catId: string) => void;
    onStepCans: (catId: string, step: CanStep) => void;
    onAddCat: () => void;
}

interface SettingsProps {
    cat: Cat;
    onChange: (cat: Cat) => void;
    onStepCans: (step: CanStep) => void;
    onBack: () => void;
    onRemove: () => void;
}

interface Props {
    store: SettingsStore;
    opened: SavedSettings;
    signInAgain: () => Promise<void>;
    catalog: FoodCatalog;
    home: (props: HomeProps) => ReactNode;
    settings: (props: SettingsProps) => ReactNode;
}

export function Screens({ store, opened, signInAgain, catalog, home, settings }: Props) {
    const { isTryOut, isChangedElsewhere, unreadableReason, unsavedBar, homeScreen, settingsScreen } = useScreens(
        store,
        opened,
        catalog,
        signInAgain,
    );

    if (unreadableReason !== undefined) {
        return <UnreadableNotice reason={unreadableReason} />;
    }

    return (
        <>
            {isChangedElsewhere && (
                <Notice label="Settings changed elsewhere">
                    <p>
                        The Settings changed on another device since this page opened them. They are shown as they are
                        now: make your change again.
                    </p>
                </Notice>
            )}
            {settingsScreen === undefined ? home(homeScreen) : settings(settingsScreen)}
            {isTryOut && <UnsavedBar {...unsavedBar} />}
        </>
    );
}
