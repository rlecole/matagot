import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { inMemorySettingsStore } from './mocks/inMemorySettingsStore';
import { SettingsConflict, saveSettings } from './saveSettings';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });

describe('saveSettings', () => {
    it('writes the Settings and returns the new version', async () => {
        const store = inMemorySettingsStore();

        const version = await saveSettings(store, CAT_A, undefined);

        await expect(store.load()).resolves.toMatchObject({ settingsFile: CAT_A, version });
    });

    it('refuses a save over Settings changed elsewhere, with the latest Settings', async () => {
        const store = inMemorySettingsStore();
        const loadedVersion = await store.save(CAT_A, undefined);
        const latestVersion = await store.save(CAT_B, loadedVersion);

        const failure: unknown = await saveSettings(store, CAT_A, loadedVersion).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(SettingsConflict);
        expect(failure).toHaveProperty('kind', 'conflict');
        expect(failure).toHaveProperty('latest', {
            kind: 'found',
            settingsFile: CAT_B,
            version: latestVersion,
            isOneOfSeveral: false,
        });
    });

    it('passes on any other failure of the save', async () => {
        const store = {
            ...inMemorySettingsStore(),
            save: (): Promise<string> => Promise.reject(new DomainError('unauthenticated', 'Sign-in needed')),
        };

        const failure: unknown = await saveSettings(store, CAT_A, undefined).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(DomainError);
        expect(failure).not.toBeInstanceOf(SettingsConflict);
        expect(failure).toHaveProperty('kind', 'unauthenticated');
    });
});
