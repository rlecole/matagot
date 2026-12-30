import { expect } from 'vitest';
import { DomainError } from '../domainError';
import { parseSettingsFile } from '../parseSettingsFile';
import type { ReadSettingsFile } from '../settingsFile';

export const theSettingsFileRead = (raw: unknown): ReadSettingsFile => {
    const settingsFile = parseSettingsFile(raw);
    if (settingsFile instanceof DomainError) {
        return expect.unreachable(settingsFile.message);
    }
    return settingsFile;
};
