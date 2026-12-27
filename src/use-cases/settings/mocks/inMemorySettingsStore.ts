import { DomainError } from '@/domain/domainError';
import type { SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from '../settingsStore';
import type { StoreSetup } from './settingsStoreContract';

interface HeldFile {
    modifiedAt: Date;
    content: SettingsFile | 'unreadable';
    version: string;
}

export const inMemorySettingsStore = ({ files = [], failure }: StoreSetup = {}): SettingsStore => {
    let versions = 0;
    const nextVersion = (): string => {
        versions += 1;
        return String(versions);
    };
    const held: HeldFile[] = files.map((file) => ({ ...file, version: file.version ?? nextVersion() }));
    const latest = (): HeldFile | undefined =>
        held.reduce<HeldFile | undefined>(
            (newest, file) => (newest === undefined || file.modifiedAt > newest.modifiedAt ? file : newest),
            undefined,
        );
    const checkReachable = (): void => {
        if (failure !== undefined) {
            throw new DomainError(failure, `The store fails as ${failure}`);
        }
    };

    return {
        load: async (): Promise<StoredSettings> => {
            checkReachable();
            const file = latest();
            if (file === undefined) {
                return { kind: 'none' };
            }
            if (file.content === 'unreadable') {
                throw new DomainError('invalid', 'The settings file cannot be read');
            }
            return {
                kind: 'found',
                settingsFile: file.content,
                version: file.version,
                isOneOfSeveral: held.length > 1,
                modifiedAt: file.modifiedAt,
            };
        },
        save: async (settingsFile, loadedVersion): Promise<string> => {
            checkReachable();
            const file = latest();
            if (file?.content === 'unreadable' || file?.version !== loadedVersion) {
                throw new DomainError('conflict', 'The settings file changed since it was loaded');
            }
            const version = nextVersion();
            // Stands in for the time of the save without a clock: later than every file held.
            const modifiedAt = new Date(Math.max(0, ...held.map((held) => held.modifiedAt.getTime())) + 1);
            if (file === undefined) {
                held.push({ modifiedAt, content: settingsFile, version });
            } else {
                file.content = settingsFile;
                file.version = version;
                file.modifiedAt = modifiedAt;
            }
            return version;
        },
    };
};
