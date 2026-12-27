import type { Cat } from './cat';
import { DomainError } from './domainError';

export interface SettingsFile {
    // The version of the file's format, raised when its shape changes.
    readonly formatVersion: 1;
    // In the order the Cats are shown.
    readonly cats: readonly Cat[];
}

// Where the Owner starts when there is no Settings file yet.
export const EMPTY_SETTINGS_FILE: SettingsFile = { formatVersion: 1, cats: [] };

export const changeCat = (settingsFile: SettingsFile, catId: string, change: (cat: Cat) => Cat): SettingsFile => ({
    ...settingsFile,
    cats: settingsFile.cats.map((cat) => (cat.id === catId ? change(cat) : cat)),
});

// Reported to the Owner, never written over: the revision names the file in the store.
export class UnreadableSettingsFile extends DomainError {
    readonly revision: string;

    constructor(revision: string) {
        super('invalid', 'The settings file cannot be read');
        this.revision = revision;
    }
}
