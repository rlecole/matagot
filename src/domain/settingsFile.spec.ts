import { describe, expect, it } from 'vitest';
import { aCat } from './mocks/aCat';
import { aSettingsFile } from './mocks/aSettingsFile';
import { changeCat } from './settingsFile';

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
