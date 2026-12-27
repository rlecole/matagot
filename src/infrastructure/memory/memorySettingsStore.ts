import { DomainError } from '@/domain/domainError';
import { type SettingsFile, UnreadableSettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from '@/use-cases/settings/settingsStore';

interface HeldFile {
    modifiedAt: Date;
    content: SettingsFile | 'unreadable';
    revision: string;
}

interface StoredFile {
    readonly modifiedAt: Date;
    readonly content: SettingsFile | 'unreadable';
}

// The page starts with no file and nothing failing; tests set files and failures up.
interface MemorySetup {
    readonly files?: readonly StoredFile[];
    // Every call fails as when a new Sign-in is needed, or when the store cannot be reached.
    readonly failure?: 'unauthenticated' | 'upstream';
    // Limits the failure to saves, as when the network drops during a save and is back for the next load.
    readonly failingCall?: 'save';
}

// Keeps the Settings file in the page's memory only, so a reload starts again without one.
export const memorySettingsStore = ({ files = [], failure, failingCall }: MemorySetup = {}): SettingsStore & {
    // Stands for a settings file created elsewhere, by another device.
    readonly addFile: (file: StoredFile) => void;
} => {
    let revisions = 0;
    const nextRevision = (): string => {
        revisions += 1;
        return String(revisions);
    };
    const held: HeldFile[] = [];
    const addFile = (file: StoredFile): void => {
        held.push({ ...file, revision: nextRevision() });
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
                throw new UnreadableSettingsFile(file.revision);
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
