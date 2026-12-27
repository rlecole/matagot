import { afterEach, describe, expect, it, vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { driveSettingsStore } from './driveSettingsStore';
import { standInDrive } from './mocks/standInDrive';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });

const driveHolding = (...files: Parameters<ReturnType<typeof standInDrive>['addFile']>[0][]) => {
    const drive = standInDrive({ token: 'token-1' });
    files.forEach(drive.addFile);
    vi.stubGlobal('fetch', drive.fetch);
    return drive;
};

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
        ['text that is not JSON', 'Cat A: 18 g'],
        ['JSON that is not Settings', '{ "formatVersion": 1, "cats": [{ "name": "Cat A" }] }'],
    ])('reports a file holding %s as unreadable', async (_case, content) => {
        driveHolding({ modifiedTime: new Date('2026-12-01'), content });

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({ kind: 'invalid' });
    });

    it('passes on a failure that is not about the content of the file', async () => {
        driveHolding({ modifiedTime: new Date('2026-12-01'), content: '"held"' });
        const { parse } = JSON;
        const outOfMemory = new RangeError('Out of memory');
        vi.spyOn(JSON, 'parse').mockImplementation((text: string) => {
            if (text === '"held"') {
                throw outOfMemory;
            }
            const parsed: unknown = parse(text);
            return parsed;
        });

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toBe(outOfMemory);
    });

    it("creates the Settings file at the first save, visible in the Owner's Drive under its name", async () => {
        const drive = driveHolding();

        await driveSettingsStore(() => 'token-1').save(CAT_A, undefined);

        expect(drive.files).toMatchObject([
            { name: 'Matagot settings.json', mimeType: 'application/json', space: 'drive', trashed: false },
        ]);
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

    it('keeps the Settings file as readable JSON text through every save', async () => {
        const drive = driveHolding();
        const store = driveSettingsStore(() => 'token-1');
        const created = await store.save(CAT_A, undefined);
        const createdText = drive.files[0].content;

        await store.save(CAT_B, created);

        expect(JSON.parse(createdText)).toEqual(CAT_A);
        expect(JSON.parse(drive.files[0].content)).toEqual(CAT_B);
        expect(drive.files[0].content).toContain('\n    "cats": [\n');
    });

    it('asks for a new Sign-in when there is no token, without calling Drive', async () => {
        const fetch = vi.fn();
        vi.stubGlobal('fetch', fetch);
        const store = driveSettingsStore(() => undefined);

        await expect(store.load()).rejects.toMatchObject({ kind: 'unauthenticated' });
        await expect(store.save(CAT_A, undefined)).rejects.toMatchObject({ kind: 'unauthenticated' });
        expect(fetch).not.toHaveBeenCalled();
    });

    it.each([403, 500, 503])('fails as upstream when Drive answers %i', async (status) => {
        vi.stubGlobal('fetch', standInDrive({ token: 'token-1', status }).fetch);

        await expect(driveSettingsStore(() => 'token-1').load()).rejects.toMatchObject({ kind: 'upstream' });
    });
});
