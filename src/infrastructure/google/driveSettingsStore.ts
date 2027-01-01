import { DomainError } from '@/domain/domainError';
import { isRecord } from '@/domain/isRecord';
import { settingsFileInUse } from '@/domain/settingsFile/settingsFileInUse';
import { parseSettingsFile } from '@/domain/settingsFile/parseSettingsFile';
import {
    type ReadSettingsFile,
    type SettingsFile,
    type StoredSettings,
    UnreadableSettingsFile,
} from '@/domain/settingsFile/settingsFile';
import { notJson } from '@/domain/settingsFile/settingsFileFields';
import type { SettingsStore } from '@/use-cases/settings/settingsStore';

// The Settings file is found by this name, so the Owner can see it in Drive and keep it if the page goes.
const SETTINGS_FILE_NAME = 'Matagot settings.json';

const FILES = 'https://www.googleapis.com/drive/v3/files';
const UPLOADS = 'https://www.googleapis.com/upload/drive/v3/files';
// 'drive' is the Owner's visible Drive, not the hidden app folder; the bin is left out.
const FIND_THE_FILE = new URLSearchParams({
    q: `name = '${SETTINGS_FILE_NAME}' and trashed = false`,
    spaces: 'drive',
    fields: 'files(id,headRevisionId,modifiedTime)',
});
// The line between the parts of an upload must appear in neither part: it grows until the text lacks it.
const boundaryAbsentFrom = (text: string): string => {
    let boundary = 'matagot-settings-file-part';
    while (text.includes(boundary)) {
        boundary += '-x';
    }
    return boundary;
};

const SIGN_IN_AGAIN = 'Drive needs a new Sign-in.';
const UNREACHABLE = 'Drive cannot be reached. Check the connection, then try again.';
const CHANGED_ELSEWHERE = 'The Settings file changed in Drive since it was loaded.';

interface DriveFile {
    readonly id: string;
    // Drive's head revision of the file, with the file's identifier: two files found by the same name never share
    // a revision. Not Drive's `version`, which also rises for changes that leave the content as it was.
    readonly revision: string;
    readonly modifiedAt: Date;
}

const unexpectedAnswer = (options?: ErrorOptions): DomainError =>
    new DomainError('upstream', 'Drive gave an answer the page cannot read.', options);

// Drive answers a write with the file's identifier and new head revision, as `fields` asks.
const revisionOf = (raw: unknown): string => {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.headRevisionId !== 'string') {
        throw unexpectedAnswer();
    }
    return `${raw.id}@${raw.headRevisionId}`;
};

const listedFileOf = (raw: unknown): DriveFile => {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.modifiedTime !== 'string') {
        throw unexpectedAnswer();
    }
    const modifiedAt = new Date(raw.modifiedTime);
    if (Number.isNaN(modifiedAt.getTime())) {
        throw unexpectedAnswer();
    }
    return { id: raw.id, revision: revisionOf(raw), modifiedAt };
};

// The browser reports a connection that drops while an answer is read as a TypeError.
const bodyOf = async (response: Response): Promise<string> => {
    try {
        return await response.text();
    } catch (error: unknown) {
        throw new DomainError('upstream', UNREACHABLE, { cause: error });
    }
};

const answerOf = async (response: Response): Promise<unknown> => {
    const body = await bodyOf(response);
    try {
        const answer: unknown = JSON.parse(body);
        return answer;
    } catch (error: unknown) {
        if (error instanceof SyntaxError) {
            throw unexpectedAnswer({ cause: error });
        }
        throw error;
    }
};

const filesOf = (raw: unknown): DriveFile[] => {
    if (!isRecord(raw) || !Array.isArray(raw.files)) {
        throw unexpectedAnswer();
    }
    return raw.files.map(listedFileOf);
};

// Readable as text, so the file outlives the page.
const fileContentOf = (settingsFile: SettingsFile): string => `${JSON.stringify(settingsFile, null, 4)}\n`;

// A download that breaks off is Drive's failure, not the file's.
const readable = async (revision: string, download: Response): Promise<ReadSettingsFile | UnreadableSettingsFile> => {
    const content = await bodyOf(download);
    let raw: unknown;
    try {
        raw = JSON.parse(content);
    } catch (error: unknown) {
        if (error instanceof SyntaxError) {
            return new UnreadableSettingsFile(revision, notJson(), error);
        }
        throw error;
    }
    const settingsFile = parseSettingsFile(raw);
    return settingsFile instanceof DomainError ? new UnreadableSettingsFile(revision, settingsFile) : settingsFile;
};

// The reasons of a 403 that a new Sign-in can fix: the page's access was withdrawn or no longer holds.
const ACCESS_REASONS = ['insufficientPermissions', 'authError'];

// Drive's error answer lists its reasons as `error.errors[].reason`; an answer of another shape gives none.
const reasonsOf = (body: string): string[] => {
    let answer: unknown;
    try {
        answer = JSON.parse(body);
    } catch (error: unknown) {
        if (error instanceof SyntaxError) {
            return [];
        }
        throw error;
    }
    const errors = isRecord(answer) && isRecord(answer.error) ? answer.error.errors : undefined;
    return Array.isArray(errors)
        ? errors.flatMap((error: unknown) =>
              isRecord(error) && typeof error.reason === 'string' ? [error.reason] : [],
          )
        : [];
};

// Finds the Settings file in the Owner's Drive on the token of the current Sign-in, which lives in memory only.
export const driveSettingsStore = (accessToken: () => string | undefined): SettingsStore => {
    const call = async (url: string, init: RequestInit = {}): Promise<Response> => {
        const token = accessToken();
        if (token === undefined) {
            throw new DomainError('unauthenticated', SIGN_IN_AGAIN);
        }
        const headers = new Headers(init.headers);
        headers.set('Authorization', `Bearer ${token}`);
        let response: Response;
        try {
            response = await fetch(url, { ...init, headers });
        } catch (error: unknown) {
            throw new DomainError('upstream', UNREACHABLE, { cause: error });
        }
        // Drive answers 401 to an expired token, and 403 for a withdrawn access or with no reason it gives: only a
        // new Sign-in gives a token that works. Any other 403 (a rate limit, a quota) is Drive's, not the Sign-in's.
        const isAccessRefused =
            response.status === 403 &&
            (await bodyOf(response).then(reasonsOf)).every((reason) => ACCESS_REASONS.includes(reason));
        if (response.status === 401 || isAccessRefused) {
            throw new DomainError('unauthenticated', SIGN_IN_AGAIN);
        }
        if (!response.ok) {
            throw new DomainError('upstream', `Drive refused the request (${response.status}). Try again.`);
        }
        return response;
    };

    const findFiles = async (): Promise<DriveFile[]> =>
        filesOf(await answerOf(await call(`${FILES}?${FIND_THE_FILE}`)));

    const download = async ({ id, revision }: DriveFile): Promise<ReadSettingsFile | UnreadableSettingsFile> =>
        readable(revision, await call(`${FILES}/${encodeURIComponent(id)}?alt=media`));

    const create = async (settingsFile: SettingsFile): Promise<Response> => {
        const metadata = JSON.stringify({ name: SETTINGS_FILE_NAME, mimeType: 'application/json' });
        const content = fileContentOf(settingsFile);
        // The metadata holds only the name and the type, so the content alone can hold the boundary.
        const boundary = boundaryAbsentFrom(content);
        const body = [
            `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
            `--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n`,
            `--${boundary}--`,
        ].join('');
        return call(`${UPLOADS}?uploadType=multipart&fields=id,headRevisionId`, {
            method: 'POST',
            headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
            body,
        });
    };

    const replace = async (file: DriveFile, settingsFile: SettingsFile): Promise<Response> =>
        call(`${UPLOADS}/${encodeURIComponent(file.id)}?uploadType=media&fields=id,headRevisionId`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: fileContentOf(settingsFile),
        });

    return {
        load: async (): Promise<StoredSettings> => {
            const files = await findFiles();
            const file = settingsFileInUse(files);
            if (file === undefined) {
                return { kind: 'none' };
            }
            const settingsFile = await download(file);
            if (settingsFile instanceof UnreadableSettingsFile) {
                throw settingsFile;
            }
            return {
                kind: 'found',
                settingsFile,
                revision: file.revision,
                isOneOfSeveral: files.length > 1,
                modifiedAt: file.modifiedAt,
            };
        },
        // Drive's files.update takes no precondition on the revision, so the check comes just before the write:
        // two devices saving within that moment can both pass it, and the later write wins.
        save: async (settingsFile, loadedRevision): Promise<string | DomainError<'conflict'>> => {
            const file = settingsFileInUse(await findFiles());
            if (file?.revision !== loadedRevision) {
                return new DomainError('conflict', CHANGED_ELSEWHERE);
            }
            if (file === undefined) {
                return revisionOf(await answerOf(await create(settingsFile)));
            }
            // A file that cannot be read is reported to the Owner, never written over.
            const held = await download(file);
            if (held instanceof UnreadableSettingsFile) {
                return new DomainError('conflict', CHANGED_ELSEWHERE, { cause: held });
            }
            return revisionOf(await answerOf(await replace(file, settingsFile)));
        },
    };
};
