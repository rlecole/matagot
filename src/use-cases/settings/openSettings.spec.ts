import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aFormerCat } from '@/domain/mocks/aFormerCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { memorySettingsStore } from './mocks/memorySettingsStore';
import { openSettings } from './openSettings';
import { saveSettings } from './saveSettings';

const CATALOG = [aFood({ id: 'pellets', calorieFigure: 3659 })];

describe('openSettings', () => {
    it('returns the saved Settings and the revision they were loaded at', async () => {
        const store = memorySettingsStore();
        const settingsFile = aSettingsFile({ cats: [aCat({ name: 'Cat A' })] });
        const revision = await store.save(settingsFile, undefined);

        await expect(openSettings(store, CATALOG)).resolves.toMatchObject({
            saved: { settingsFile, revision },
            stored: { kind: 'found', isOneOfSeveral: false },
        });
    });

    it('opens a file of a former format converted, written in the current format only at the next Save', async () => {
        const cat = aFormerCat({ pellets: [{ foodId: 'pellets', share: 100 }] });
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: { formatVersion: 1, cats: [cat] } }],
        });

        const { saved } = await openSettings(store, CATALOG);

        // 100% of the guide's 50 g at the Reference weight, at 3659 kcal/kg.
        const { referenceWeightLb, portionSize, ...kept } = cat;
        expect(saved.settingsFile).toEqual(
            aSettingsFile({
                cats: [{ ...kept, pellets: [{ foodId: 'pellets', dailyGrams: 50 }], calorieTarget: 183 }],
            }),
        );
        await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: 1, cats: [cat] } });

        await saveSettings(store, CATALOG, saved.settingsFile, saved.revision);

        await expect(store.load()).resolves.toMatchObject({ settingsFile: saved.settingsFile });
    });

    it('opens a file of the format 2 converted too, and leaves it unwritten until the next Save', async () => {
        const cat = aFormerCat({ pellets: [{ foodId: 'pellets', share: 100 }], calorieTarget: 190 });
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: { formatVersion: 2, cats: [cat] } }],
        });

        const { saved } = await openSettings(store, CATALOG);

        const { referenceWeightLb, portionSize, ...kept } = cat;
        expect(saved.settingsFile).toEqual(
            aSettingsFile({
                cats: [{ ...kept, pellets: [{ foodId: 'pellets', dailyGrams: 50 }], calorieTarget: 190 }],
            }),
        );
        await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: 2, cats: [cat] } });
    });

    it('opens a file of the format 3 without its Reference weights, unwritten until the next Save', async () => {
        const cat = aCat({ pellets: [{ foodId: 'pellets', dailyGrams: 50 }], calorieTarget: 190 });
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: { formatVersion: 3, cats: [cat] } }],
        });

        const { saved } = await openSettings(store, CATALOG);

        expect(saved.settingsFile).toEqual(aSettingsFile({ cats: [cat] }));
        await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: 3, cats: [cat] } });
    });

    it('gives an empty Settings file to start from when there is none, and creates nothing', async () => {
        const store = memorySettingsStore();

        await expect(openSettings(store, CATALOG)).resolves.toEqual({
            saved: { settingsFile: { formatVersion: 4, cats: [] }, revision: undefined },
            stored: { kind: 'none' },
        });
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it.each(['unauthenticated', 'upstream'] as const)('passes on a %s failure of the store', async (failure) => {
        const store = memorySettingsStore({ failure });

        const error: unknown = await openSettings(store, CATALOG).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(DomainError);
        expect(error).toHaveProperty('kind', failure);
    });
});
