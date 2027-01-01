import { afterEach, describe, expect, it, vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import { driveSettingsStore } from './driveSettingsStore';
import { standInDrive } from './mocks/standInDrive';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });

// An answer whose body breaks off while it is read: the browser reports the dropped connection as a TypeError.
const brokenOff = (failure: Error, status = 200): Response =>
    new Response(
        new ReadableStream({
            start: (controller) => {
                controller.error(failure);
            },
        }),
        { status },
    );

const driveHolding = (...files: Parameters<ReturnType<typeof standInDrive>['addFile']>[0][]) => {
    const drive = standInDrive({ token: 'token-1' });
    files.forEach(drive.addFile);
    vi.stubGlobal('fetch', drive.fetch);
    return drive;
};

// The Revision of the one file Drive holds: its identifier with its head revision.
const revisionIn = (drive: ReturnType<typeof standInDrive>): string => `file-1@${drive.files[0].headRevisionId}`;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('driveSettingsStore', () => {
    it('finds the Settings file by its name, leaving out the bin and the hidden app folder', async () => {
        driveHolding(
            { modifiedTime: new Date('2026-12-01'), content: JSON.stringify(CAT_A) },
            { modifiedTime: new Date('2026-12-20'), content: JSON.stringify(CAT_B), trashed: true },
            { modifiedTime: new Date('2026-12-20'), content: JSON.stringify(CAT_B), name: 'Matagot settings (1).json' },
            { modifiedTime: new Date('2026-12-20'), content: JSON.stringify(CAT_B), space: 'appDataFolder' },
        );

        await expect(driveSettingsStore(() => 'token-1').load()).resolves.toMatchObject({
            settingsFile: CAT_A,
            isOneOfSeveral: false,
        });
    });

    it.each([
        ['JSON that is not Settings', '{ "formatVersion": 2, "cats": [{}] }'],
        ['text that is not JSON', '{ "formatVersion": 2, "cats": '],
    ])('reports a file holding %s as unreadable, with its Revision', async (_case, content) => {
        const drive = driveHolding({ modifiedTime: new Date('2026-12-01'), content });

        const failure: unknown = await driveSettingsStore(() => 'token-1')
            .load()
            .catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(UnreadableSettingsFile);
        expect(failure).toHaveProperty('revision', revisionIn(drive));
    });

    it('fails as upstream, not unreadable, when the download of the file breaks off', async () => {
        const drive = driveHolding({ modifiedTime: new Date('2026-12-01'), content: JSON.stringify(CAT_A) });
        const failure = new TypeError('The connection dropped');
        vi.stubGlobal('fetch', async (input: string, init?: RequestInit) =>
            input.includes('alt=media') ? brokenOff(failure) : drive.fetch(input, init),
        );

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({
            kind: 'upstream',
            cause: failure,
        });
    });

    it("creates the Settings file at the first save, visible in the Owner's Drive under its name", async () => {
        const drive = driveHolding();

        await driveSettingsStore(() => 'token-1').save(CAT_A, undefined);

        expect(drive.files).toMatchObject([{ name: 'Matagot settings.json', mimeType: 'application/json' }]);
    });

    it('never asks Drive to put the Settings file in the hidden app folder', async () => {
        const drive = driveHolding();
        const requests: { method: string; url: string; body: string }[] = [];
        vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
            requests.push({
                method: init?.method ?? 'GET',
                url: input,
                body: typeof init?.body === 'string' ? init.body : '',
            });
            return drive.fetch(input, init);
        });
        const store = driveSettingsStore(() => 'token-1');

        await store.save(CAT_A, undefined);
        await store.save(CAT_B, revisionIn(drive));

        expect(requests.map(({ method }) => method)).toEqual(expect.arrayContaining(['POST', 'PATCH']));
        for (const { url, body } of requests) {
            expect(url).not.toContain('appDataFolder');
            expect(body).not.toContain('appDataFolder');
        }
    });

    it('saves Settings whose text holds the line that separates the parts of an upload', async () => {
        driveHolding();
        const store = driveSettingsStore(() => 'token-1');
        const settingsFile = aSettingsFile({
            cats: [aCat({ name: '\r\n--matagot-settings-file-part\r\nContent-Type: text/plain\r\n\r\n--' })],
        });

        const revision = await store.save(settingsFile, undefined);

        await expect(store.load()).resolves.toMatchObject({ settingsFile, revision });
    });

    it('saves Settings whose text holds the boundary it would try next as well', async () => {
        driveHolding();
        const store = driveSettingsStore(() => 'token-1');
        const settingsFile = aSettingsFile({ cats: [aCat({ name: '--matagot-settings-file-part-x--' })] });

        const revision = await store.save(settingsFile, undefined);

        await expect(store.load()).resolves.toMatchObject({ settingsFile, revision });
    });

    it('keeps the Settings file as readable JSON text through every save', async () => {
        const drive = driveHolding();
        const store = driveSettingsStore(() => 'token-1');
        await store.save(CAT_A, undefined);
        const createdText = drive.files[0].content;

        await store.save(CAT_B, revisionIn(drive));

        expect(JSON.parse(createdText)).toEqual(CAT_A);
        expect(JSON.parse(drive.files[0].content)).toEqual(CAT_B);
    });

    it("writes the format 7, with each pellet food's Serving time", async () => {
        const drive = driveHolding();
        const pellets = [
            { foodId: 'digestive-care', column: 'low', dailyGrams: 12, servingTime: 'morning' },
            { foodId: 'appetite-control-care', column: 'low', dailyGrams: 40, servingTime: 'both' },
        ] as const;

        await driveSettingsStore(() => 'token-1').save(aSettingsFile({ cats: [aCat({ pellets })] }), undefined);

        expect(JSON.parse(drive.files[0].content)).toMatchObject({ formatVersion: 7, cats: [{ pellets }] });
    });

    it('asks for a new Sign-in when there is no token, without calling Drive', async () => {
        const fetch = vi.fn();
        vi.stubGlobal('fetch', fetch);
        const store = driveSettingsStore(() => undefined);

        await expect(store.load()).rejects.toMatchObject({ kind: 'unauthenticated' });
        await expect(store.save(CAT_A, undefined)).rejects.toMatchObject({ kind: 'unauthenticated' });
        expect(fetch).not.toHaveBeenCalled();
    });

    it.each([[['insufficientPermissions']], [['authError']], [[]]])(
        'asks for a new Sign-in when Drive answers 403 with the reasons %j, as when access was withdrawn',
        async (reasons) => {
            vi.stubGlobal('fetch', standInDrive({ token: 'token-1', status: 403, reasons }).fetch);

            await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({
                kind: 'unauthenticated',
            });
        },
    );

    it('asks for a new Sign-in when Drive answers 403 with a body that is not JSON', async () => {
        vi.stubGlobal('fetch', async () => new Response('<html>Forbidden</html>', { status: 403 }));

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({ kind: 'unauthenticated' });
    });

    it('fails as upstream when the body of a 403 breaks off while it is read', async () => {
        const failure = new TypeError('The connection dropped');
        vi.stubGlobal('fetch', async () => brokenOff(failure, 403));

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({
            kind: 'upstream',
            cause: failure,
        });
    });

    it.each(['rateLimitExceeded', 'userRateLimitExceeded', 'quotaExceeded'])(
        'fails as upstream, with no new Sign-in, when Drive answers 403 for %s',
        async (reason) => {
            vi.stubGlobal('fetch', standInDrive({ token: 'token-1', status: 403, reasons: [reason] }).fetch);

            await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({ kind: 'upstream' });
        },
    );

    it('fails as upstream, keeping the failed request as the cause, when Drive cannot be reached', async () => {
        const failure = new TypeError('Failed to fetch');
        vi.stubGlobal('fetch', async () => Promise.reject(failure));

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({
            kind: 'upstream',
            cause: failure,
        });
    });

    it.each([500, 503])('fails as upstream when Drive answers %i', async (status) => {
        vi.stubGlobal('fetch', standInDrive({ token: 'token-1', status }).fetch);

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({ kind: 'upstream' });
    });

    it.each([
        ['a list with no files', {}],
        ['a file with no identifier', { files: [{ headRevisionId: 'r1', modifiedTime: '2026-12-01T00:00:00Z' }] }],
        [
            'a file with no head revision',
            { files: [{ id: 'file-1', version: '2', modifiedTime: '2026-12-01T00:00:00Z' }] },
        ],
        ['a file with no modification time', { files: [{ id: 'file-1', headRevisionId: 'r1' }] }],
        [
            'a file with a modification time that is no date',
            { files: [{ id: 'file-1', headRevisionId: 'r1', modifiedTime: 'soon' }] },
        ],
    ])('fails as upstream when Drive answers the search with %s', async (_case, answer) => {
        vi.stubGlobal('fetch', async () => Response.json(answer));

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({ kind: 'upstream' });
    });

    it('fails as upstream when Drive answers a save with no head revision', async () => {
        const drive = driveHolding();
        vi.stubGlobal('fetch', async (input: string, init?: RequestInit) =>
            init?.method === 'POST' ? Response.json({ id: 'file-1', version: '2' }) : drive.fetch(input, init),
        );

        await expect(driveSettingsStore(() => 'token-1').save(CAT_A, undefined)).rejects.toMatchObject({
            kind: 'upstream',
        });
    });

    it('saves when only the version of the file was raised since the load, its content being as loaded', async () => {
        const drive = driveHolding({ modifiedTime: new Date('2026-12-01'), content: JSON.stringify(CAT_A) });
        const store = driveSettingsStore(() => 'token-1');
        const stored = await store.load();
        expect(stored.kind).toBe('found');
        const revision = stored.kind === 'found' ? stored.revision : undefined;
        drive.touchMetadata('file-1');

        await store.save(CAT_B, revision);

        expect(JSON.parse(drive.files[0].content)).toEqual(CAT_B);
    });

    it('passes on a failure to read the file before a save, rather than refusing the save', async () => {
        const drive = driveHolding({ modifiedTime: new Date('2026-12-01'), content: JSON.stringify(CAT_A) });
        const store = driveSettingsStore(() => 'token-1');
        const stored = await store.load();
        const revision = stored.kind === 'found' ? stored.revision : undefined;
        vi.stubGlobal('fetch', async (input: string, init?: RequestInit) =>
            input.includes('alt=media') ? new Response(null, { status: 503 }) : drive.fetch(input, init),
        );

        await expect(store.save(CAT_B, revision)).rejects.toMatchObject({ kind: 'upstream' });
    });

    it.each([
        ['search', 'GET'],
        ['first save', 'POST'],
        ['later save', 'PATCH'],
    ])(
        'fails as upstream, with the parsing error as its cause, when Drive answers a %s with text that is not JSON',
        async (_call, method) => {
            const drive = driveHolding();
            const store = driveSettingsStore(() => 'token-1');
            if (method === 'PATCH') {
                await store.save(CAT_A, undefined);
            }
            const revision = method === 'PATCH' ? revisionIn(drive) : undefined;
            vi.stubGlobal('fetch', async (input: string, init?: RequestInit) =>
                (init?.method ?? 'GET') === method && !input.includes('alt=media')
                    ? new Response('<html>Drive</html>', { status: 200 })
                    : drive.fetch(input, init),
            );

            const failure: unknown = await (method === 'GET' ? store.load() : store.save(CAT_B, revision)).catch(
                (error: unknown) => error,
            );

            expect(failure).toMatchObject({ kind: 'upstream', message: 'Drive gave an answer the page cannot read.' });
            expect(failure).toHaveProperty('cause', expect.any(SyntaxError));
        },
    );

    it('fails as upstream when an answer from Drive breaks off', async () => {
        const failure = new TypeError('The connection dropped');
        vi.stubGlobal('fetch', async () => brokenOff(failure));

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({
            kind: 'upstream',
            cause: failure,
        });
    });
});
