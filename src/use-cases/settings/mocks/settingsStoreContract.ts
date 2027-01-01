import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { aCat } from '@/domain/mocks/aCat';
import { aFormerCat } from '@/domain/mocks/aFormerCat';
import { aPellets } from '@/domain/mocks/aPellets';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { type StoredSettings, UnreadableSettingsFile } from '@/domain/settingsFile/settingsFile';
import type { SettingsStore } from '../settingsStore';
import type { AddFile, StoreSetup } from './memorySettingsStore';
import { theRevisionSaved } from './theRevisionSaved';

const CAT_A = aSettingsFile({ cats: [aCat({ id: 'cat-a', name: 'Cat A' })] });
const CAT_B = aSettingsFile({ cats: [aCat({ id: 'cat-b', name: 'Cat B' })] });
const UNREADABLE = [
    {
        holding: 'text that is not JSON',
        content: 'unreadable',
        reason: 'Settings file: the file is not JSON.',
        fault: SyntaxError,
    },
    {
        holding: 'a wrong value',
        content: aSettingsFile({ cats: [aCat({ id: 'cat-a', calorieTarget: 0 })] }),
        reason: 'Settings file: the Calorie target of cat-a is not a whole number in its range.',
        fault: DomainError,
    },
] as const;
const CATS_A_AND_B = aSettingsFile({ cats: [aCat({ id: 'cat-a' }), aCat({ id: 'cat-b' })] });

const expectFailure = async (call: Promise<unknown>, kind: string): Promise<void> => {
    const failure: unknown = await call.then(
        () => undefined,
        (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(DomainError);
    expect(failure).toHaveProperty('kind', kind);
};

const expectRefused = async (save: Promise<unknown>): Promise<void> => {
    const refusal = await save;
    expect(refusal).toBeInstanceOf(DomainError);
    expect(refusal).toHaveProperty('kind', 'conflict');
};

const loaded = async (store: SettingsStore): Promise<Extract<StoredSettings, { kind: 'found' }>> => {
    const stored = await store.load();
    if (stored.kind === 'none') {
        throw new DomainError('not-found', 'No settings file');
    }
    return stored;
};

export interface StoreUnderTest {
    readonly store: SettingsStore;
    readonly addFile: AddFile;
}

// Every implementation of SettingsStore runs this suite; makeStore builds one holding the given files.
export const settingsStoreContract = (name: string, makeStore: (setup: StoreSetup) => StoreUnderTest): void => {
    const storeWith = (setup: StoreSetup): SettingsStore => makeStore(setup).store;

    describe(`${name} (SettingsStore contract)`, () => {
        it('finds nothing when there is no settings file', async () => {
            await expect(storeWith({}).load()).resolves.toEqual({ kind: 'none' });
        });

        it('loads the one settings file at the revision a save is then accepted over', async () => {
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });

            const stored = await loaded(store);

            expect(stored).toMatchObject({
                settingsFile: CAT_A,
                isOneOfSeveral: false,
                modifiedAt: new Date('2026-12-01'),
            });
            await expect(theRevisionSaved(store, CAT_B, stored.revision)).resolves.not.toBe(stored.revision);
        });

        it('loads a settings file of a former format as it is', async () => {
            const beforeTargets = { formatVersion: 1, cats: [aFormerCat({ id: 'cat-a' })] } as const;
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: beforeTargets }] });

            await expect(loaded(store)).resolves.toMatchObject({ settingsFile: beforeTargets });
        });

        it('loads the most recently modified of several settings files, and says there are several', async () => {
            const store = storeWith({
                files: [
                    { modifiedAt: new Date('2026-11-01'), content: CAT_A },
                    { modifiedAt: new Date('2026-12-20'), content: CAT_B },
                    { modifiedAt: new Date('2026-12-10'), content: CATS_A_AND_B },
                ],
            });

            await expect(store.load()).resolves.toMatchObject({
                settingsFile: CAT_B,
                isOneOfSeveral: true,
                modifiedAt: new Date('2026-12-20'),
            });
        });

        it('saves to the file that was used among several, which stays the one used next', async () => {
            const store = storeWith({
                files: [
                    { modifiedAt: new Date('2026-11-01'), content: CAT_A },
                    { modifiedAt: new Date('2026-12-20'), content: CAT_B },
                ],
            });
            const used = await loaded(store);

            const revision = await theRevisionSaved(store, CATS_A_AND_B, used.revision);

            const next = await loaded(store);

            expect(next).toMatchObject({ settingsFile: CATS_A_AND_B, revision, isOneOfSeveral: true });
            expect(next.modifiedAt.getTime()).toBeGreaterThan(new Date('2026-12-20').getTime());
        });

        it.each(UNREADABLE)(
            'says what is wrong in a settings file holding $holding, with the fault as the cause',
            async ({ content, reason, fault }) => {
                const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content }] });

                const failure: unknown = await store.load().catch((error: unknown) => error);

                expect(failure).toBeInstanceOf(UnreadableSettingsFile);
                expect(failure).toMatchObject({ kind: 'invalid', message: reason });
                expect(failure).toHaveProperty('cause', expect.any(fault));
            },
        );

        it.each(UNREADABLE)(
            'never writes over a settings file holding $holding, which is then the cause of the refusal',
            async ({ content }) => {
                const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content }] });
                const failure: unknown = await store.load().catch((error: unknown) => error);
                if (!(failure instanceof UnreadableSettingsFile)) {
                    throw new DomainError('invalid', 'The store did not report the unreadable file');
                }

                await expectRefused(store.save(CAT_A, undefined));
                const refusal = await store.save(CAT_A, failure.revision);
                expect(refusal).toHaveProperty('kind', 'conflict');
                expect(refusal).toHaveProperty('cause', expect.any(UnreadableSettingsFile));
                await expectFailure(store.load(), 'invalid');
            },
        );

        it('creates the settings file at the first save', async () => {
            const store = storeWith({});

            const revision = await theRevisionSaved(store, CAT_A);

            await expect(store.load()).resolves.toMatchObject({
                kind: 'found',
                settingsFile: CAT_A,
                revision,
                isOneOfSeveral: false,
            });
        });

        it('loads each pellet food back at the Serving time it was saved with', async () => {
            const store = storeWith({});
            const pellets = [
                aPellets({ foodId: 'digestive-care', dailyGrams: 12, servingTime: 'morning' }),
                aPellets({ foodId: 'appetite-control-care', dailyGrams: 40, servingTime: 'evening' }),
            ];
            const settingsFile = aSettingsFile({ cats: [aCat({ id: 'cat-b', pellets })] });

            await store.save(settingsFile, undefined);

            await expect(loaded(store)).resolves.toMatchObject({ settingsFile });
        });

        it('saves over the revision that was loaded and returns a new revision', async () => {
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });
            const before = await loaded(store);

            const revision = await theRevisionSaved(store, CAT_B, before.revision);

            expect(revision).not.toBe(before.revision);
            await expect(loaded(store)).resolves.toMatchObject({ settingsFile: CAT_B, revision });
        });

        it('saves twice in a row, each over the revision the save before returned', async () => {
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });
            const first = await theRevisionSaved(store, CAT_B, (await loaded(store)).revision);

            const second = await theRevisionSaved(store, CATS_A_AND_B, first);

            await expect(loaded(store)).resolves.toMatchObject({ settingsFile: CATS_A_AND_B, revision: second });
        });

        it('refuses a save over a revision that is no longer the latest', async () => {
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });
            const before = await loaded(store);
            await store.save(CAT_B, before.revision);

            await expectRefused(store.save(CATS_A_AND_B, before.revision));
            await expect(loaded(store)).resolves.toMatchObject({ settingsFile: CAT_B });
        });

        it('refuses a save carrying a revision when there is no file, as after a deletion elsewhere', async () => {
            const store = storeWith({});

            await expectRefused(store.save(CAT_A, 'deleted-revision'));
            await expect(store.load()).resolves.toEqual({ kind: 'none' });
        });

        it('refuses a save over the revision loaded once a newer settings file appears elsewhere', async () => {
            const { store, addFile } = makeStore({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });
            const before = await loaded(store);
            addFile({ modifiedAt: new Date('2026-12-20'), content: CAT_B });

            await expectRefused(store.save(CATS_A_AND_B, before.revision));
            await expect(loaded(store)).resolves.toMatchObject({ settingsFile: CAT_B });
        });

        it('refuses a first save when a settings file already exists', async () => {
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }] });

            await expectRefused(store.save(CAT_B, undefined));
            await expect(loaded(store)).resolves.toMatchObject({ settingsFile: CAT_A });
        });

        it.each(['unauthenticated', 'upstream'] as const)('fails as %s on every call', async (failure) => {
            const store = storeWith({ files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }], failure });

            await expectFailure(store.load(), failure);
            await expectFailure(store.save(CAT_B, undefined), failure);
        });

        it.each(['unauthenticated', 'upstream'] as const)(
            'answers again once a %s failure is over',
            async (failure) => {
                const store = storeWith({
                    files: [{ modifiedAt: new Date('2026-12-01'), content: CAT_A }],
                    failure,
                    failures: 1,
                });

                await expectFailure(store.load(), failure);
                await expect(loaded(store)).resolves.toMatchObject({ settingsFile: CAT_A });
            },
        );
    });
};
