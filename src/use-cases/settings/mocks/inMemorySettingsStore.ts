import { DomainError } from '@/domain/domainError';
import type { SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from '../settingsStore';
import type { StoreSetup, StoreUnderTest } from './settingsStoreContract';

interface HeldFile {
    modifiedAt: Date;
    content: SettingsFile | 'unreadable';
    revision: string;
}

interface InMemorySetup extends StoreSetup {
    // Limits the failure to saves, as when the network drops during a save and is back for the next load.
    readonly failingCall?: 'save';
}

export const inMemorySettingsStore = ({ files = [], failure, failingCall }: InMemorySetup = {}): SettingsStore &
    Pick<StoreUnderTest, 'addFile'> => {
    let revisions = 0;
    const nextRevision = (): string => {
        revisions += 1;
        return String(revisions);
    };
    const held: HeldFile[] = [];
    const addFile: StoreUnderTest['addFile'] = (file) => {
        held.push({ ...file, revision: file.revision ?? nextRevision() });
    };
    files.forEach(addFile);
    const latest = (): HeldFile | undefined =>
        held.reduce<HeldFile | undefined>(
            (newest, file) => (newest === undefined || file.modifiedAt > newest.modifiedAt ? file : newest),
            undefined,
        );
    const checkReachable = (call: 'load' | 'save'): void => {
        if (failure !== undefined && (failingCall === undefined || failingCall === call)) {
            throw new DomainError(failure, `The store fails as ${failure}`);
        }
    };

    return {
        addFile,
        load: async (): Promise<StoredSettings> => {
            checkReachable('load');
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
                revision: file.revision,
                isOneOfSeveral: held.length > 1,
                modifiedAt: file.modifiedAt,
            };
        },
        save: async (settingsFile, loadedRevision): Promise<string> => {
            checkReachable('save');
            const file = latest();
            if (file?.content === 'unreadable' || file?.revision !== loadedRevision) {
                throw new DomainError('conflict', 'The settings file changed since it was loaded');
            }
            const revision = nextRevision();
            // Stands in for the time of the save without a clock: later than every file held.
            const modifiedAt = new Date(Math.max(0, ...held.map((other) => other.modifiedAt.getTime())) + 1);
            if (file === undefined) {
                held.push({ modifiedAt, content: settingsFile, revision });
            } else {
                file.content = settingsFile;
                file.revision = revision;
                file.modifiedAt = modifiedAt;
            }
            return revision;
        },
    };
};
