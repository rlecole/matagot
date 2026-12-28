import type { SettingsFile, StoredSettings } from '@/domain/settingsFile';

// Every call fails with a DomainError: an UnreadableSettingsFile when the file cannot be read,
// 'unauthenticated' when a new Sign-in is needed, 'upstream' when the store cannot be reached.
export interface SettingsStore {
    // When there are several files, the most recently modified one, and isOneOfSeveral and modifiedAt say which.
    load(): Promise<StoredSettings>;
    // Writes only over the revision that was loaded, or, with no revision, only when there is no file yet;
    // otherwise fails with 'conflict'. Returns the new revision.
    save(settingsFile: SettingsFile, loadedRevision: string | undefined): Promise<string>;
}
