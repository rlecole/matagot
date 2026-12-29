import type { SettingsFile } from '../settingsFile';

export const aSettingsFile = (fields: Partial<SettingsFile> = {}): SettingsFile => ({
    formatVersion: 6,
    cats: [],
    ...fields,
});
