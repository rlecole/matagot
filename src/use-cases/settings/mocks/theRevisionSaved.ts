import { expect } from 'vitest';
import { DomainError } from '@/domain/domainError';
import type { SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore } from '../settingsStore';

// The new revision of a Save the store accepts: a refused one fails the test.
export const theRevisionSaved = async (
    store: SettingsStore,
    settingsFile: SettingsFile,
    loadedRevision?: string,
): Promise<string> => {
    const revision = await store.save(settingsFile, loadedRevision);
    if (revision instanceof DomainError) {
        return expect.unreachable(revision.message);
    }
    return revision;
};
