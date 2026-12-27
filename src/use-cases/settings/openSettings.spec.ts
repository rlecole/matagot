import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { inMemorySettingsStore } from './mocks/inMemorySettingsStore';
import { openSettings } from './openSettings';

describe('openSettings', () => {
    it('returns the saved Settings and the version they were loaded at', async () => {
        const store = inMemorySettingsStore();
        const settingsFile = aSettingsFile({ cats: [aCat({ name: 'Cat A' })] });
        const version = await store.save(settingsFile, undefined);

        await expect(openSettings(store)).resolves.toMatchObject({
            kind: 'found',
            settingsFile,
            version,
            isOneOfSeveral: false,
        });
    });

    it('uses the most recently modified of several files, and says which one it is', async () => {
        const store = inMemorySettingsStore({
            files: [
                { modifiedAt: new Date('2026-12-20'), content: aSettingsFile({ cats: [aCat({ name: 'Cat B' })] }) },
                { modifiedAt: new Date('2026-11-01'), content: aSettingsFile({ cats: [aCat({ name: 'Cat A' })] }) },
            ],
        });

        await expect(openSettings(store)).resolves.toMatchObject({
            kind: 'found',
            settingsFile: { cats: [{ name: 'Cat B' }] },
            isOneOfSeveral: true,
            modifiedAt: new Date('2026-12-20'),
        });
    });

    it('fails as invalid when the settings file cannot be read', async () => {
        const store = inMemorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: 'unreadable' }] });

        const failure: unknown = await openSettings(store).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(DomainError);
        expect(failure).toHaveProperty('kind', 'invalid');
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
