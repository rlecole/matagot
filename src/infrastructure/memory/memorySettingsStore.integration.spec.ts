import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from './memorySettingsStore';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b' })] });

describe('memorySettingsStore', () => {
    it('holds no settings file until the first save', async () => {
        await expect(memorySettingsStore().load()).resolves.toEqual({ kind: 'none' });
    });

    it('loads what was last saved, at the revision the save returned', async () => {
        const store = memorySettingsStore();
        const first = await store.save(CAT_A, undefined);
        const second = await store.save(CAT_B, first);

        await expect(store.load()).resolves.toMatchObject({
            kind: 'found',
            settingsFile: CAT_B,
            revision: second,
            isOneOfSeveral: false,
        });
        expect(second).not.toBe(first);
    });

    it('refuses a save that does not carry the revision held', async () => {
        const store = memorySettingsStore();
        const first = await store.save(CAT_A, undefined);
        await store.save(CAT_B, first);

        await expect(store.save(CAT_A, first)).rejects.toHaveProperty('kind', 'conflict');
        await expect(store.save(CAT_A, undefined)).rejects.toHaveProperty('kind', 'conflict');
    });
});
