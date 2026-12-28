import { isRecord } from '@/domain/isRecord';

// Stands in for the Drive HTTP API on the page's `fetch`: it holds files in memory and answers the calls the
// Settings file needs (list by query, download, multipart create, media update) as Drive documents them,
// field selection included. Any other call is answered 400, as Drive answers a request it cannot read.
interface StandInFile {
    readonly id: string;
    readonly name: string;
    readonly mimeType: string;
    readonly space: 'drive' | 'appDataFolder';
    readonly trashed: boolean;
    readonly version: number;
    // Unlike the version, it changes only when the content does.
    readonly headRevisionId: string;
    readonly modifiedTime: Date;
    readonly content: string;
}

type NewFile = Partial<StandInFile> & Pick<StandInFile, 'modifiedTime' | 'content'>;

interface DriveOptions {
    readonly token: string;
    // Every call gets this status, as when Drive is down or refuses the page, with these reasons in its errors.
    readonly status?: number;
    readonly reasons?: readonly string[];
}

const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const driveError = (status: number, reasons: readonly string[] = ['badRequest']): Response =>
    json(
        {
            error: {
                code: status,
                message: `Drive: ${status}`,
                errors: reasons.map((reason) => ({ domain: 'global', reason })),
            },
        },
        status,
    );

// Answers only the fields asked for, as Drive does: a field not asked for is left out.
const pick = (file: StandInFile, fields: readonly string[]): Record<string, unknown> => {
    const shown: Record<string, unknown> = {
        id: file.id,
        version: String(file.version),
        headRevisionId: file.headRevisionId,
        modifiedTime: file.modifiedTime.toISOString(),
    };
    return Object.fromEntries(fields.map((field) => [field, shown[field]]));
};

const fieldsIn = (url: URL, wrapper?: string): readonly string[] => {
    const fields = url.searchParams.get('fields') ?? '';
    const inner = wrapper === undefined ? fields : (new RegExp(`^${wrapper}\\((.*)\\)$`).exec(fields)?.[1] ?? '');
    return inner.split(',');
};

// Reads the two query terms Drive's search language allows here; any other term is a request Drive refuses.
const matcherOf = (query: string): ((file: StandInFile) => boolean) | undefined => {
    const tests = query.split(' and ').map((term) => {
        const name = /^name = '((?:[^'\\]|\\.)*)'$/.exec(term)?.[1];
        if (name !== undefined) {
            return (file: StandInFile) => file.name === name.replace(/\\(.)/g, '$1');
        }
        return term === 'trashed = false' ? (file: StandInFile) => !file.trashed : undefined;
    });
    return tests.every((test) => test !== undefined) ? (file) => tests.every((test) => test(file)) : undefined;
};

// A multipart/related body: the metadata part, then the content part.
const partsOf = (contentType: string, body: string): string[] | undefined => {
    const boundary = /boundary=([^;]+)/.exec(contentType)?.[1];
    if (boundary === undefined) {
        return undefined;
    }
    return body
        .split(`--${boundary}`)
        .slice(1, -1)
        .map((part) => part.slice(part.indexOf('\r\n\r\n') + 4).replace(/\r\n$/, ''));
};

export const standInDrive = ({ token, status, reasons }: DriveOptions) => {
    let accepted = token;
    // Stands for the token running out: from then on Drive accepts only the next one.
    const acceptOnly = (next: string): void => {
        accepted = next;
    };
    const files: StandInFile[] = [];
    let revisions = 0;
    const nextRevisionId = (): string => {
        revisions += 1;
        return `head-revision-${revisions}`;
    };
    const addFile = (file: NewFile): void => {
        files.push({
            id: `file-${files.length + 1}`,
            name: 'Matagot settings.json',
            mimeType: 'application/json',
            space: 'drive',
            trashed: false,
            version: 1,
            headRevisionId: nextRevisionId(),
            ...file,
        });
    };
    // A write is later than every file held, without reading the clock.
    const nextModifiedTime = (): Date =>
        new Date(Math.max(0, ...files.map(({ modifiedTime }) => modifiedTime.getTime())) + 1000);

    // Drive goes on processing an upload after it answers, and raises the file's version for it: the version
    // a write answers with is no longer the file's at the next search, though the content is the same.
    const answerThenProcess = (index: number, url: URL): Response => {
        const answered = json(pick(files[index], fieldsIn(url)));
        files[index] = { ...files[index], version: files[index].version + 1 };
        return answered;
    };

    // Drive raises a file's version for a change to its metadata too, with no write of the content.
    const touchMetadata = (id: string): void => {
        const index = files.findIndex((file) => file.id === id);
        if (index === -1) {
            throw new Error(`The stand-in Drive holds no file ${id}`);
        }
        files[index] = { ...files[index], version: files[index].version + 1 };
    };

    const answer = (method: string, url: URL, headers: Headers, body: string): Response => {
        const path = url.pathname;
        const one = /^\/(?:upload\/)?drive\/v3\/files\/([^/]+)$/.exec(path)?.[1];
        const held = files.findIndex(({ id }) => id === one);
        if (method === 'GET' && path === '/drive/v3/files') {
            const matches = matcherOf(url.searchParams.get('q') ?? '');
            if (matches === undefined || url.searchParams.get('spaces') !== 'drive') {
                return driveError(400);
            }
            const found = files.filter((file) => file.space === 'drive' && matches(file));
            return json({ files: found.map((file) => pick(file, fieldsIn(url, 'files'))) });
        }
        if (one !== undefined && held === -1) {
            return driveError(404);
        }
        if (method === 'GET' && one !== undefined && url.searchParams.get('alt') === 'media') {
            return new Response(files[held].content, { status: 200 });
        }
        if (
            method === 'POST' &&
            path === '/upload/drive/v3/files' &&
            url.searchParams.get('uploadType') === 'multipart'
        ) {
            const parts = partsOf(headers.get('Content-Type') ?? '', body);
            if (parts?.length !== 2) {
                return driveError(400);
            }
            const metadata: unknown = JSON.parse(parts[0]);
            if (!isRecord(metadata) || typeof metadata.name !== 'string' || typeof metadata.mimeType !== 'string') {
                return driveError(400);
            }
            addFile({
                name: metadata.name,
                mimeType: metadata.mimeType,
                modifiedTime: nextModifiedTime(),
                content: parts[1],
            });
            return answerThenProcess(files.length - 1, url);
        }
        if (method === 'PATCH' && path.startsWith('/upload/') && url.searchParams.get('uploadType') === 'media') {
            const file = files[held];
            files[held] = {
                ...file,
                content: body,
                version: file.version + 1,
                headRevisionId: nextRevisionId(),
                modifiedTime: nextModifiedTime(),
            };
            return answerThenProcess(held, url);
        }
        return driveError(400);
    };

    const fetch = async (input: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
        const request = new Request(input, init);
        if (request.headers.get('Authorization') !== `Bearer ${accepted}`) {
            return driveError(401);
        }
        if (status !== undefined) {
            return driveError(status, reasons);
        }
        return answer(request.method, new URL(request.url), request.headers, await request.text());
    };

    return { fetch, files, addFile, acceptOnly, touchMetadata };
};
