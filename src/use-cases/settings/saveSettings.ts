import { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { savedSettingsOf } from '@/domain/savedSettings';
import { type SavedSettings, type SettingsFile, UnreadableSettingsFile } from '@/domain/settingsFile';
import type { SettingsStore } from './settingsStore';

// The Settings file changed since it was loaded: the Owner redoes the change on the latest Settings.
export class SettingsConflict extends DomainError {
    // Empty Settings with no Revision when the file was deleted elsewhere.
    readonly latest: SavedSettings;

    constructor(latest: SavedSettings) {
        super('conflict', 'The Settings changed elsewhere since they were loaded');
        this.latest = latest;
    }
}

export const saveSettings = async (
    store: SettingsStore,
    // The latest Settings of a refused Save open as openSettings opens them.
    catalog: FoodCatalog,
    settingsFile: SettingsFile,
    loadedRevision: string | undefined,
): Promise<string> => {
    try {
        return await store.save(settingsFile, loadedRevision);
    } catch (error: unknown) {
        if (error instanceof DomainError && error.kind === 'conflict') {
            const latest = savedSettingsOf(await store.load(), catalog);
            throw latest instanceof UnreadableSettingsFile ? latest : new SettingsConflict(latest);
        }
        throw error;
    }
};
