import type { Cat } from './cat';

export interface SettingsFile {
    // The version of the file's format, raised when its shape changes.
    readonly formatVersion: 1;
    // In the order the Cats are shown.
    readonly cats: readonly Cat[];
}
