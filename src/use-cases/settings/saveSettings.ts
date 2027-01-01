import { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { savedSettingsOf } from '@/domain/settingsFile/savedSettings';
import { type SavedSettings, type SettingsFile, UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import type { SettingsStore } from './settingsStore';

// The Settings file changed since it was loaded: the Owner redoes the change on the latest Settings.
export class SettingsConflict extends DomainError {
    // Empty Settings with no Revision when the file was deleted elsewhere.
    readonly latest: SavedSettings;

    constructor(latest: SavedSettings, refusal: DomainError<'conflict'>) {
        super('conflict', 'The Settings changed elsewhere since they were loaded', { cause: refusal });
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
    const revision = await store.save(settingsFile, loadedRevision);
    if (!(revision instanceof DomainError)) {
        return revision;
    }
    const latest = savedSettingsOf(await store.load(), catalog);
    throw latest instanceof UnreadableSettingsFile ? latest : new SettingsConflict(latest, revision);
};
