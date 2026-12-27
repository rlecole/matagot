import type { Cat } from './cat';

export interface SettingsFile {
    // The version of the file's format, raised when its shape changes.
    readonly formatVersion: 1;
    // In the order the Cats are shown.
    readonly cats: readonly Cat[];
}

// Where the Owner starts when there is no Settings file yet.
export const EMPTY_SETTINGS_FILE: SettingsFile = { formatVersion: 1, cats: [] };
