import type { DomainError } from '@/domain/domainError';
import type { SettingsFile, StoredSettings } from '@/domain/settingsFile/settingsFile';

// Every call fails with a DomainError: 'unauthenticated' when a new Sign-in is needed, 'upstream' when the store cannot
// be reached.
export interface SettingsStore {
    // When there are several files, the most recently modified one, and isOneOfSeveral and modifiedAt say which.
    // Fails with an UnreadableSettingsFile when the file cannot be read.
    load(): Promise<StoredSettings>;
    // Writes only over the revision that was loaded, or, with no revision, only when there is no file yet, and never
    // over a file that cannot be read. Returns the new revision, or a 'conflict' when the save is refused.
    save(settingsFile: SettingsFile, loadedRevision: string | undefined): Promise<string | DomainError<'conflict'>>;
}
