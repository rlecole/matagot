import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { inMemorySettingsStore } from './mocks/inMemorySettingsStore';
import { openSettings } from './openSettings';

describe('openSettings', () => {
    it('returns the saved Settings and the revision they were loaded at', async () => {
        const store = inMemorySettingsStore();
        const settingsFile = aSettingsFile({ cats: [aCat({ name: 'Cat A' })] });
        const revision = await store.save(settingsFile, undefined);

        await expect(openSettings(store)).resolves.toMatchObject({
            kind: 'found',
            settingsFile,
            revision,
            isOneOfSeveral: false,
        });
    });

    it('gives an empty Settings file to start from when there is none, and creates nothing', async () => {
        const store = inMemorySettingsStore();

        await expect(openSettings(store)).resolves.toEqual({
            kind: 'none',
            settingsFile: { formatVersion: 1, cats: [] },
        });
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });
});
