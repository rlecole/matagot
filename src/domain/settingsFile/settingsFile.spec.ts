import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { addCat, changeCat, removeCat, unusedCatId } from './settingsFile';

describe('changeCat', () => {
    it('changes the one Cat named, in its place, and leaves the others as they are', () => {
        const settingsFile = aSettingsFile({
            cats: [aCat({ id: 'first', name: 'First' }), aCat({ id: 'second' }), aCat({ id: 'third', name: 'Third' })],
        });

        const changed = changeCat(settingsFile, 'second', (cat) => ({ ...cat, name: 'Renamed' }));

        expect(changed).toEqual(
            aSettingsFile({
                cats: [
                    aCat({ id: 'first', name: 'First' }),
                    aCat({ id: 'second', name: 'Renamed' }),
                    aCat({ id: 'third', name: 'Third' }),
                ],
            }),
        );
    });
});

describe('addCat', () => {
    it('adds the Cat after the others', () => {
        const settingsFile = aSettingsFile({ cats: [aCat({ id: 'cat-a' })] });

        expect(addCat(settingsFile, aCat({ id: 'cat-b', name: 'Cat B' }))).toEqual(
            aSettingsFile({ cats: [aCat({ id: 'cat-a' }), aCat({ id: 'cat-b', name: 'Cat B' })] }),
        );
    });
});

describe('removeCat', () => {
    it('removes the one Cat named and keeps the others in their order', () => {
        const settingsFile = aSettingsFile({
            cats: [aCat({ id: 'first' }), aCat({ id: 'second' }), aCat({ id: 'third' })],
        });

        expect(removeCat(settingsFile, 'second')).toEqual(
            aSettingsFile({ cats: [aCat({ id: 'first' }), aCat({ id: 'third' })] }),
        );
    });
});

describe('unusedCatId', () => {
    it('gives the first of cat-1, cat-2 and so on that no Cat of the file has', () => {
        expect(unusedCatId(aSettingsFile())).toBe('cat-1');
        expect(unusedCatId(aSettingsFile({ cats: [aCat({ id: 'cat-1' }), aCat({ id: 'cat-3' })] }))).toBe('cat-2');
        expect(unusedCatId(aSettingsFile({ cats: [aCat({ id: 'cat-2' }), aCat({ id: 'cat-1' })] }))).toBe('cat-3');
    });
});
