import { DomainError } from '@/domain/domainError';
import { settingsFileInUse } from '@/domain/settingsFileInUse';
import { type SettingsFile, UnreadableSettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from '../settingsStore';

// A file another program wrote: text that is not JSON, or JSON that is not Settings.
type UnreadableContent = 'unreadable' | 'not Settings';

interface HeldFile {
    modifiedAt: Date;
    content: SettingsFile | UnreadableContent;
    revision: string;
}

interface StoredFile {
    readonly modifiedAt: Date;
    readonly content: SettingsFile | UnreadableContent;
}

// What any store under the contract suite can be set up with: the page starts with no file and nothing failing.
export interface StoreSetup {
    readonly files?: readonly StoredFile[];
    // Every call fails as when a new Sign-in is needed, or when the store cannot be reached.
    readonly failure?: 'unauthenticated' | 'upstream';
}

interface MemorySetup extends StoreSetup {
    // Limits the failure to saves, as when the network drops during a save and is back for the next load.
    readonly failingCall?: 'save';
    // Limits the failure to the first calls it applies to, as when the connection or the Sign-in comes back.
    readonly failures?: number;
    // Each save waits for it, as on a slow connection.
    readonly savesWaitFor?: Promise<void>;
}

// Stands for a settings file created elsewhere, by another device.
export type AddFile = (file: StoredFile) => void;

// Keeps the Settings file in the page's memory only, so a reload starts again without one.
export const memorySettingsStore = ({
    files = [],
    failure,
    failingCall,
    failures = Infinity,
    savesWaitFor,
}: MemorySetup = {}): SettingsStore & {
    readonly addFile: AddFile;
} => {
    let revisions = 0;
    const nextRevision = (): string => {
        revisions += 1;
        return String(revisions);
    };
    const held: HeldFile[] = [];
    let failed = 0;
    const addFile: AddFile = (file) => {
        held.push({ ...file, revision: nextRevision() });
    };
    files.forEach(addFile);
    const latest = (): HeldFile | undefined => settingsFileInUse(held);
    const checkReachable = (call: 'load' | 'save'): void => {
        if (failure !== undefined && (failingCall === undefined || failingCall === call) && failed < failures) {
            failed += 1;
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
            if (typeof file.content === 'string') {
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
            await savesWaitFor;
            checkReachable('save');
            const file = latest();
            if (typeof file?.content === 'string' || file?.revision !== loadedRevision) {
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
