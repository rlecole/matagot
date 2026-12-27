import { DomainError } from '@/domain/domainError';
import type { SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from './settingsStore';

type LatestSettings = Extract<StoredSettings, { kind: 'found' }>;

// The Settings file changed since it was loaded: the Owner redoes the change on the latest Settings.
export class SettingsConflict extends DomainError {
    // None when the file was deleted elsewhere.
    readonly latest: LatestSettings | undefined;

    constructor(latest: LatestSettings | undefined) {
        super('conflict', 'The Settings changed elsewhere since they were loaded');
        this.latest = latest;
    }
}

export const saveSettings = async (
    store: SettingsStore,
    settingsFile: SettingsFile,
    loadedRevision: string | undefined,
): Promise<string> => {
    try {
        return await store.save(settingsFile, loadedRevision);
    } catch (error: unknown) {
        if (error instanceof DomainError && error.kind === 'conflict') {
            const latest = await store.load();
            throw new SettingsConflict(latest.kind === 'found' ? latest : undefined);
        }
        throw error;
    }
};
