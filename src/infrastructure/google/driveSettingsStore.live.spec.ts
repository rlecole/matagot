import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { isRecord } from '@/domain/isRecord';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { aWetFood } from '@/domain/mocks/aWetFood';
import type { StoredSettings } from '@/domain/settingsFile';
import { driveSettingsStore } from './driveSettingsStore';

// Runs against the real Google Drive of an account kept for this check alone, never the Owner's: the README
// says how to set it up.
const CREDENTIALS = [
    'MATAGOT_LIVE_DRIVE_CLIENT_ID',
    'MATAGOT_LIVE_DRIVE_CLIENT_SECRET',
    'MATAGOT_LIVE_DRIVE_REFRESH_TOKEN',
] as const;

// Two Cats, a Wet food and Pellets at each Serving time, so that a load proves each comes back as saved.
const CATS_A_AND_B = aSettingsFile({
    cats: [
        aCat({
            id: 'cat-a',
            name: 'Cat A',
            pellets: [
                { foodId: 'digestive-care', column: 'low', dailyGrams: 12, servingTime: 'morning' },
                { foodId: 'appetite-control-care', column: 'low', dailyGrams: 40, servingTime: 'evening' },
            ],
            wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 3, servingTime: 'both' })],
        }),
        aCat({
            id: 'cat-b',
            name: 'Cat B',
            morningShare: 40,
            pellets: [{ foodId: 'dental-care', column: 'normal', dailyGrams: 30, servingTime: 'both' }],
        }),
    ],
});
const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });

const FILES = 'https://www.googleapis.com/drive/v3/files';

let accessToken: string | undefined;

const credential = (name: (typeof CREDENTIALS)[number]): string => {
    const value = process.env[name];
    if (value === undefined || value === '') {
        throw new Error(`Set ${CREDENTIALS.join(', ')} to run the live check of Drive (see the README).`);
    }
    return value;
};

// Exchanges the refresh token of the check's account for an access token, as the Sign-in gives the page one.
const signIn = async (): Promise<string> => {
    const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
            'grant_type': 'refresh_token',
            'client_id': credential('MATAGOT_LIVE_DRIVE_CLIENT_ID'),
            'client_secret': credential('MATAGOT_LIVE_DRIVE_CLIENT_SECRET'),
            'refresh_token': credential('MATAGOT_LIVE_DRIVE_REFRESH_TOKEN'),
        }),
    });
    const answer: unknown = await response.json();
    if (!response.ok || !isRecord(answer) || typeof answer.access_token !== 'string') {
        throw new Error(`Google gave no access token for the live check (${response.status}).`);
    }
    return answer.access_token;
};

const store = () => driveSettingsStore(() => accessToken);

interface SeenFile {
    readonly id: string;
    readonly name: string;
    readonly trashed: boolean;
}

const seenFileOf = (raw: unknown): SeenFile => {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string') {
        throw new Error('Drive listed a file the live check cannot read.');
    }
    return { id: raw.id, name: raw.name, trashed: raw.trashed === true };
};

const driveCall = async (url: string, method = 'GET', body?: object): Promise<Response> => {
    const response = await fetch(url, {
        method,
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
        throw new Error(`Drive refused the live check's ${method} (${response.status}).`);
    }
    return response;
};

// Every file the check can see, in the bin too: the Drive is left as it was found when this list is the same.
const filesSeen = async (): Promise<SeenFile[]> => {
    const query = new URLSearchParams({ spaces: 'drive', pageSize: '1000', fields: 'files(id,name,trashed)' });
    const answer: unknown = await (await driveCall(`${FILES}?${query}`)).json();
    if (!isRecord(answer) || !Array.isArray(answer.files)) {
        throw new Error('Drive gave a list of files the live check cannot read.');
    }
    return answer.files.map(seenFileOf).sort((one, other) => one.id.localeCompare(other.id));
};

let found: SeenFile[] = [];

// The one file the check added since the Drive was found.
const addedFileId = async (): Promise<string> => {
    const kept = new Set(found.map(({ id }) => id));
    const [added] = (await filesSeen()).filter(({ id }) => !kept.has(id));
    if (added === undefined) {
        throw new Error('The live check found no file where it saved one.');
    }
    return added.id;
};

const changeAddedFile = async (change: object): Promise<void> => {
    await driveCall(`${FILES}/${encodeURIComponent(await addedFileId())}`, 'PATCH', change);
};

const loaded = async (): Promise<Extract<StoredSettings, { kind: 'found' }>> => {
    const stored = await store().load();
    if (stored.kind === 'none') {
        throw new Error('The live check found no Settings file where it saved one.');
    }
    return stored;
};

describe('driveSettingsStore on the real Drive', () => {
    beforeAll(async () => {
        accessToken = await signIn();
    });

    // With the drive.file scope the check sees only files it created, so a Settings file here is one a killed run left
    // behind, not the Owner's. The check then writes nothing: the README says how to clear it.
    beforeEach(async () => {
        found = await filesSeen();
        if (found.some((file) => file.name === 'Matagot settings.json' && !file.trashed)) {
            throw new Error('The Drive of the live check holds a Settings file: it is not kept for the check alone.');
        }
    });

    // Deleted for good, not put in the bin, so that the Drive is as it was found.
    afterEach(async () => {
        const kept = new Set(found.map(({ id }) => id));
        const added = (await filesSeen()).filter(({ id }) => !kept.has(id));
        for (const { id } of added) {
            await driveCall(`${FILES}/${encodeURIComponent(id)}`, 'DELETE');
        }

        await expect(filesSeen()).resolves.toEqual(found);
    });

    it('finds nothing when there is no Settings file', async () => {
        await expect(store().load()).resolves.toEqual({ kind: 'none' });
    });

    it('creates one visible Matagot settings.json at the first save, and loads back all it holds', async () => {
        const revision = await store().save(CATS_A_AND_B, undefined);

        const added = (await filesSeen()).filter((file) => !found.some(({ id }) => id === file.id));
        expect(added).toEqual([expect.objectContaining({ name: 'Matagot settings.json', trashed: false })]);
        await expect(store().load()).resolves.toMatchObject({
            kind: 'found',
            settingsFile: CATS_A_AND_B,
            revision,
            isOneOfSeveral: false,
        });
    });

    it('accepts a save over the revision loaded, and gives a new revision', async () => {
        await store().save(CAT_A, undefined);
        const before = await loaded();

        const revision = await store().save(CAT_B, before.revision);

        expect(revision).not.toBe(before.revision);
        await expect(store().load()).resolves.toMatchObject({ settingsFile: CAT_B, revision });
    });

    it('accepts two saves in a row, each over the revision the one before gave', async () => {
        const first = await store().save(CAT_A, undefined);
        const second = await store().save(CAT_B, first);

        const third = await store().save(CATS_A_AND_B, second);

        await expect(store().load()).resolves.toMatchObject({ settingsFile: CATS_A_AND_B, revision: third });
    });

    it('refuses a save over a revision that is no longer the latest as a conflict', async () => {
        const before = await store().save(CAT_A, undefined);
        await store().save(CAT_B, before);

        await expect(store().save(CATS_A_AND_B, before)).rejects.toMatchObject({ kind: 'conflict' });
        await expect(store().load()).resolves.toMatchObject({ settingsFile: CAT_B });
    });

    it('refuses a first save as a conflict when a Settings file already exists', async () => {
        await store().save(CAT_A, undefined);

        await expect(store().save(CAT_B, undefined)).rejects.toMatchObject({ kind: 'conflict' });
        await expect(store().load()).resolves.toMatchObject({ settingsFile: CAT_A });
    });

    it('refuses a save carrying a revision as a conflict when the file was deleted elsewhere', async () => {
        const revision = await store().save(CAT_A, undefined);
        await driveCall(`${FILES}/${encodeURIComponent(await addedFileId())}`, 'DELETE');

        await expect(store().save(CAT_B, revision)).rejects.toMatchObject({ kind: 'conflict' });
        await expect(store().load()).resolves.toEqual({ kind: 'none' });
    });

    it('fails as unauthenticated on every call with a token Google does not know', async () => {
        const unknown = driveSettingsStore(() => 'made-up-token');

        await expect(unknown.load()).rejects.toMatchObject({ kind: 'unauthenticated' });
        await expect(unknown.save(CAT_A, undefined)).rejects.toMatchObject({ kind: 'unauthenticated' });
    });

    it('finds nothing when the only Settings file is in the bin', async () => {
        await store().save(CAT_A, undefined);
        await changeAddedFile({ trashed: true });

        await expect(store().load()).resolves.toEqual({ kind: 'none' });
    });

    it('saves when only the version of the file was raised since the load, its content being as loaded', async () => {
        await store().save(CAT_A, undefined);
        const before = await loaded();
        await changeAddedFile({ description: 'raises the version, not the content' });

        const revision = await store().save(CAT_B, before.revision);

        await expect(store().load()).resolves.toMatchObject({ settingsFile: CAT_B, revision });
    });
});
