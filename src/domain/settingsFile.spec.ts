import { describe, expect, it } from 'vitest';
import { DomainError } from './domainError';
import { UnreadableSettingsFile } from './settingsFile';

describe('UnreadableSettingsFile', () => {
    it('is an invalid failure carrying the revision of the file that cannot be read', () => {
        const failure = new UnreadableSettingsFile('revision-7');

        expect(failure).toBeInstanceOf(DomainError);
        expect(failure.kind).toBe('invalid');
        expect(failure.revision).toBe('revision-7');
    });
});
