import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from './mocks/memorySettingsStore';
import { openSettings } from './openSettings';

describe('openSettings', () => {
    it('returns the saved Settings and the revision they were loaded at', async () => {
        const store = memorySettingsStore();
        const settingsFile = aSettingsFile({ cats: [aCat({ name: 'Cat A' })] });
        const revision = await store.save(settingsFile, undefined);

        await expect(openSettings(store)).resolves.toMatchObject({
            saved: { settingsFile, revision },
            stored: { kind: 'found', isOneOfSeveral: false },
        });
    });

    it('gives an empty Settings file to start from when there is none, and creates nothing', async () => {
        const store = memorySettingsStore();

        await expect(openSettings(store)).resolves.toEqual({
            saved: { settingsFile: { formatVersion: 1, cats: [] }, revision: undefined },
            stored: { kind: 'none' },
        });
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it.each(['unauthenticated', 'upstream'] as const)('passes on a %s failure of the store', async (failure) => {
        const store = memorySettingsStore({ failure });

        const error: unknown = await openSettings(store).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(DomainError);
        expect(error).toHaveProperty('kind', failure);
    });
});
