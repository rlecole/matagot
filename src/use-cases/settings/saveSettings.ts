import { DomainError } from '@/domain/domainError';
import type { SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from './settingsStore';

// The Settings file changed since it was loaded: the Owner redoes the change on the latest Settings.
export class SettingsConflict extends DomainError {
    readonly latest: StoredSettings;

    constructor(latest: StoredSettings) {
        super('conflict', 'The Settings changed elsewhere since they were loaded');
        this.latest = latest;
    }
}

export const saveSettings = async (
    store: SettingsStore,
    settingsFile: SettingsFile,
    loadedVersion: string | undefined,
): Promise<string> => {
    try {
        return await store.save(settingsFile, loadedVersion);
    } catch (error: unknown) {
        if (error instanceof DomainError && error.kind === 'conflict') {
            throw new SettingsConflict(await store.load());
        }
        throw error;
    }
};
