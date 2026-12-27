import { describe, expect, it } from 'vitest';
import { settingsFileInUse } from './settingsFileInUse';

describe('settingsFileInUse', () => {
    it('is none when there is no Settings file', () => {
        expect(settingsFileInUse([])).toBeUndefined();
    });

    it('is the most recently modified of several Settings files', () => {
        const files = [
            { id: 'older', modifiedAt: new Date('2026-11-01') },
            { id: 'newest', modifiedAt: new Date('2026-12-20') },
            { id: 'newer', modifiedAt: new Date('2026-12-10') },
        ];

        expect(settingsFileInUse(files)).toHaveProperty('id', 'newest');
    });

    it('is the first one listed when two were modified at the same time', () => {
        const files = [
            { id: 'first', modifiedAt: new Date('2026-12-20') },
            { id: 'second', modifiedAt: new Date('2026-12-20') },
        ];

        expect(settingsFileInUse(files)).toHaveProperty('id', 'first');
    });
});
