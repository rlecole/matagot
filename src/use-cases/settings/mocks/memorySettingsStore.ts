import { DomainError } from '@/domain/domainError';
import { settingsFileInUse } from '@/domain/settingsFile/settingsFileInUse';
import { parseSettingsFile } from '@/domain/settingsFile/parseSettingsFile';
import { notJson } from '@/domain/settingsFile/settingsFileFields';
import { type ReadSettingsFile, type StoredSettings, UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import type { SettingsStore } from '../settingsStore';

interface StoredFile {
    readonly modifiedAt: Date;
    // 'unreadable' stands for text that is not JSON. Settings are checked at each call, as the text of a real file is.
    readonly content: ReadSettingsFile | 'unreadable';
}

const CHANGED = 'The settings file changed since it was loaded';

type HeldFile = StoredFile & { readonly revision: string };

// What any store under the contract suite can be set up with: the page starts with no file and nothing failing.
export interface StoreSetup {
    readonly files?: readonly StoredFile[];
    // Every call fails as when a new Sign-in is needed, or when the store cannot be reached.
    readonly failure?: 'unauthenticated' | 'upstream';
    // Limits the failure to the first calls it applies to, as when the connection or the Sign-in comes back.
    readonly failures?: number;
}

interface MemorySetup extends StoreSetup {
    // Limits the failure to saves or to loads, as when the network drops during a save and is back for the next load.
    readonly failingCall?: 'load' | 'save';
    // Every call fails with this error, which the page does not expect.
    readonly bug?: Error;
    // Each save waits for it, as on a slow connection.
    readonly savesWaitFor?: Promise<void>;
}

const readFile = ({ content, revision }: HeldFile): ReadSettingsFile | UnreadableSettingsFile => {
    if (content === 'unreadable') {
        return new UnreadableSettingsFile(revision, notJson(), new SyntaxError('The text is not JSON'));
    }
    const settingsFile = parseSettingsFile(content);
    return settingsFile instanceof DomainError ? new UnreadableSettingsFile(revision, settingsFile) : settingsFile;
};

// Stands for a settings file created elsewhere, by another device.
export type AddFile = (file: StoredFile) => void;

// The SettingsStore the specs run on: it holds its files in memory, for one test.
export const memorySettingsStore = ({
    files = [],
    failure,
    failingCall,
    failures = Infinity,
    bug,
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
        if (bug !== undefined) {
            throw bug;
        }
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
            const settingsFile = readFile(file);
            if (settingsFile instanceof UnreadableSettingsFile) {
                throw settingsFile;
            }
            return {
                kind: 'found',
                settingsFile,
                revision: file.revision,
                isOneOfSeveral: held.length > 1,
                modifiedAt: file.modifiedAt,
            };
        },
        save: async (settingsFile, loadedRevision): Promise<string | DomainError<'conflict'>> => {
            await savesWaitFor;
            checkReachable('save');
            const file = latest();
            if (file?.revision !== loadedRevision) {
                return new DomainError('conflict', CHANGED);
            }
            const settingsHeld = file && readFile(file);
            if (settingsHeld instanceof UnreadableSettingsFile) {
                return new DomainError('conflict', CHANGED, { cause: settingsHeld });
            }
            const revision = nextRevision();
            // Stands in for the time of the save without a clock: later than every file held.
            const modifiedAt = new Date(Math.max(0, ...held.map((other) => other.modifiedAt.getTime())) + 1);
            const saved = { modifiedAt, content: settingsFile, revision };
            if (file === undefined) {
                held.push(saved);
            } else {
                held[held.indexOf(file)] = saved;
            }
            return revision;
        },
    };
};
