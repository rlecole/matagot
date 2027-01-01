import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aFormerCat } from '@/domain/mocks/aFormerCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import { memorySettingsStore } from './mocks/memorySettingsStore';
import { theRevisionSaved } from './mocks/theRevisionSaved';
import { SettingsConflict, saveSettings } from './saveSettings';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });

const CATALOG = [aFood({ id: 'pellets', calorieFigure: 3659 })];

describe('saveSettings', () => {
    it('writes the Settings and returns the new revision', async () => {
        const store = memorySettingsStore();

        const revision = await saveSettings(store, CATALOG, CAT_A, undefined);

        await expect(store.load()).resolves.toMatchObject({ settingsFile: CAT_A, revision });
    });

    it("refuses a save over Settings changed elsewhere, with the latest Settings and the store's refusal", async () => {
        const store = memorySettingsStore();
        const loadedRevision = await theRevisionSaved(store, CAT_A);
        const latestRevision = await theRevisionSaved(store, CAT_B, loadedRevision);

        const failure: unknown = await saveSettings(store, CATALOG, CAT_A, loadedRevision).catch(
            (error: unknown) => error,
        );

        expect(failure).toBeInstanceOf(SettingsConflict);
        expect(failure).toHaveProperty('kind', 'conflict');
        expect(failure).toHaveProperty(
            'latest',
            expect.objectContaining({ settingsFile: CAT_B, revision: latestRevision }),
        );
        expect(failure).toHaveProperty('cause', expect.any(DomainError));
        expect(failure).toHaveProperty('cause.kind', 'conflict');
        expect(failure).not.toHaveProperty('cause', expect.any(SettingsConflict));
    });

    it('gives the latest Settings of a former format converted', async () => {
        const cat = aFormerCat({ pellets: [{ foodId: 'pellets', share: 100 }] });
        const store = memorySettingsStore({
            files: [{ modifiedAt: new Date('2026-12-01'), content: { formatVersion: 1, cats: [cat] } }],
        });

        const failure: unknown = await saveSettings(store, CATALOG, CAT_A, undefined).catch((error: unknown) => error);

        // 100% of the guide's 50 g at the Reference weight, at 3659 kcal/kg.
        expect(failure).toHaveProperty(
            'latest.settingsFile',
            aSettingsFile({
                cats: [aCat({ pellets: [{ foodId: 'pellets', column: 'low', dailyGrams: 50 }], calorieTarget: 183 })],
            }),
        );
    });

    it('fails as the reload does, with the same cause, when the latest Settings cannot be loaded', async () => {
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: 'unreadable' }] });

        const failure: unknown = await saveSettings(store, CATALOG, CAT_A, undefined).catch((error: unknown) => error);

        expect(failure).not.toBeInstanceOf(SettingsConflict);
        expect(failure).toHaveProperty('kind', 'invalid');
        expect(failure).toHaveProperty('cause', expect.any(SyntaxError));
    });

    it('fails as unreadable when the latest Settings hold a column their guide does not give', async () => {
        const latest = aSettingsFile({
            cats: [aCat({ pellets: [{ foodId: 'pellets', column: 'high', dailyGrams: 50 }] })],
        });
        const store = memorySettingsStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: latest }] });

        const failure: unknown = await saveSettings(store, CATALOG, CAT_A, undefined).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(UnreadableSettingsFile);
        expect(failure).toHaveProperty('revision', '1');
    });

    it('refuses a save over a file deleted elsewhere, with empty Settings and no revision to start from', async () => {
        const store = memorySettingsStore();

        const failure: unknown = await saveSettings(store, CATALOG, CAT_A, 'revision-loaded').catch(
            (error: unknown) => error,
        );

        expect(failure).toBeInstanceOf(SettingsConflict);
        expect(failure).toHaveProperty('latest', { settingsFile: { formatVersion: 7, cats: [] }, revision: undefined });
    });

    it.each(['unauthenticated', 'upstream'] as const)(
        'passes on the %s failure of the store when the latest Settings of a refused save cannot be loaded',
        async (kind) => {
            const store = memorySettingsStore({ failure: kind, failingCall: 'load' });

            const failure: unknown = await saveSettings(store, CATALOG, CAT_A, 'revision-loaded').catch(
                (error: unknown) => error,
            );

            expect(failure).not.toBeInstanceOf(SettingsConflict);
            expect(failure).toHaveProperty('kind', kind);
        },
    );

    it('passes on a Sign-in failure of the save without loading the latest Settings', async () => {
        const store = memorySettingsStore({ failure: 'unauthenticated', failingCall: 'save' });

        const failure: unknown = await saveSettings(store, CATALOG, CAT_A, undefined).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(DomainError);
        expect(failure).not.toBeInstanceOf(SettingsConflict);
        expect(failure).toHaveProperty('kind', 'unauthenticated');
    });
});
