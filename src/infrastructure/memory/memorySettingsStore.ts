import { DomainError } from '@/domain/domainError';
import type { SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from '@/use-cases/settings/settingsStore';

interface HeldFile {
    readonly settingsFile: SettingsFile;
    readonly revision: string;
    readonly modifiedAt: Date;
}

// Keeps the Settings file in the page's memory only, so a reload starts again without one.
export const memorySettingsStore = (): SettingsStore => {
    let held: HeldFile | undefined;
    let saves = 0;

    return {
        load: async (): Promise<StoredSettings> =>
            held === undefined ? { kind: 'none' } : { kind: 'found', ...held, isOneOfSeveral: false },
        save: async (settingsFile, loadedRevision): Promise<string> => {
            if (held?.revision !== loadedRevision) {
                throw new DomainError('conflict', 'The settings file changed since it was loaded');
            }
            saves += 1;
            held = { settingsFile, revision: String(saves), modifiedAt: new Date() };
            return held.revision;
        },
    };
};
