import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aCatBeforePelletsServingTimes } from '@/domain/mocks/aCatBeforePelletsServingTimes';
import { aCatWithMealCans } from '@/domain/mocks/aCatWithMealCans';
import { aFood } from '@/domain/mocks/aFood';
import { aFormerCat } from '@/domain/mocks/aFormerCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { aPellets } from '@/domain/mocks/aPellets';
import { UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import { memorySettingsStore } from './mocks/memorySettingsStore';
import { theRevisionSaved } from './mocks/theRevisionSaved';
import { openSettings } from './openSettings';
import { saveSettings } from './saveSettings';

// Digestive Care and Digestive Care Loaf in Sauce, by their Calorie figures.
const CATALOG = [
    aFood({ id: 'pellets', calorieFigure: 3659 }),
    aFood({ id: 'loaf', kind: 'wet', calorieFigure: 806, canGrams: 85 }),
];

describe('openSettings', () => {
    it('returns the saved Settings and the revision they were loaded at', async () => {
        const store = memorySettingsStore();
        const settingsFile = aSettingsFile({ cats: [aCat({ name: 'Cat A' })] });
        const revision = await theRevisionSaved(store, settingsFile);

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
        const { referenceWeightLb, portionSize, activityLevel, wetFoods, ...kept } = cat;
        expect(saved.settingsFile).toEqual(
            aSettingsFile({
                cats: [
                    {
                        ...kept,
                        wetFoods: [],
                        pellets: [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })],
                        calorieTarget: 183,
                    },
                ],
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

        const { referenceWeightLb, portionSize, activityLevel, wetFoods, ...kept } = cat;
        expect(saved.settingsFile).toEqual(
            aSettingsFile({
                cats: [
                    {
                        ...kept,
                        wetFoods: [],
                        pellets: [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })],
                        calorieTarget: 190,
                    },
                ],
            }),
        );
        await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: 2, cats: [cat] } });
    });

    it('opens a file of the format 6 in the current one, written in it only at the next Save', async () => {
        const cat = aCatBeforePelletsServingTimes(
            aCat({ pellets: [{ foodId: 'pellets', column: 'low', dailyGrams: 30 }] }),
        );
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: { formatVersion: 6, cats: [cat] } }],
        });

        const { saved } = await openSettings(store, CATALOG);

        expect(saved.settingsFile).toEqual({ formatVersion: 7, cats: [cat] });
        await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: 6, cats: [cat] } });

        await saveSettings(store, CATALOG, saved.settingsFile, saved.revision);

        await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: 7, cats: [cat] } });
    });

    it.each([3, 4] as const)(
        'opens a file of the format %i with Cans by the day, written in the new form only at the next Save',
        async (format) => {
            // Cat A: 30 g of Digestive Care and half a Can in the evening, at 60% of the Pellets.
            const cat = aCatWithMealCans({
                morningShare: 60,
                pellets: [{ foodId: 'pellets', dailyGrams: 30 }],
                wetFoods: [{ foodId: 'loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
            });
            const store = memorySettingsStore({
                files: [{ modifiedAt: new Date('2026-12-01'), content: { formatVersion: format, cats: [cat] } }],
            });

            const { saved } = await openSettings(store, CATALOG);

            const converted = aCat({
                morningShare: 45,
                pellets: [{ foodId: 'pellets', column: 'low', dailyGrams: 30 }],
                wetFoods: [aWetFood({ foodId: 'loaf', column: 'low', dailyQuarterCans: 2, servingTime: 'evening' })],
            });
            expect(saved.settingsFile).toEqual(aSettingsFile({ cats: [converted] }));
            await expect(store.load()).resolves.toMatchObject({ settingsFile: { formatVersion: format, cats: [cat] } });

            await saveSettings(store, CATALOG, saved.settingsFile, saved.revision);

            await expect(store.load()).resolves.toMatchObject({ settingsFile: aSettingsFile({ cats: [converted] }) });
        },
    );

    it('gives an empty Settings file to start from when there is none, and creates nothing', async () => {
        const store = memorySettingsStore();

        await expect(openSettings(store, CATALOG)).resolves.toEqual({
            saved: { settingsFile: { formatVersion: 7, cats: [] }, revision: undefined },
            stored: { kind: 'none' },
        });
        await expect(store.load()).resolves.toEqual({ kind: 'none' });
    });

    it('fails as unreadable, with its Revision, when the file holds a column its guide does not give', async () => {
        const content = aSettingsFile({
            cats: [aCat({ pellets: [{ foodId: 'pellets', column: 'high', dailyGrams: 50 }] })],
        });
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content }] });

        const error: unknown = await openSettings(store, CATALOG).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(UnreadableSettingsFile);
        expect(error).toHaveProperty('revision', '1');
    });

    it.each(['unauthenticated', 'upstream'] as const)('passes on a %s failure of the store', async (failure) => {
        const store = memorySettingsStore({ failure });

        const error: unknown = await openSettings(store, CATALOG).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(DomainError);
        expect(error).toHaveProperty('kind', failure);
    });
});
