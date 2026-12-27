import type { SettingsFile } from '@/domain/settingsFile';

interface LoadedSettings {
    readonly settingsFile: SettingsFile;
    // The version of the file the Settings were read at; a save is checked against it.
    readonly version: string;
}

export type StoredSettings =
    { readonly kind: 'none' } | ({ readonly kind: 'found'; readonly isOneOfSeveral: boolean } & LoadedSettings);

// Every call fails with a DomainError: 'invalid' when the file cannot be read, 'unauthenticated' when a new
// Sign-in is needed, 'upstream' when the store cannot be reached.
export interface SettingsStore {
    // When there are several files, the most recently modified one.
    load(): Promise<StoredSettings>;
    // Writes only over the version that was loaded, or, with no version, only when there is no file yet;
    // otherwise fails with 'conflict'. Returns the new version.
    save(settingsFile: SettingsFile, loadedVersion: string | undefined): Promise<string>;
}
