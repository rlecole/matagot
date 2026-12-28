import type { SettingsFile } from '../settingsFile';

export const aSettingsFile = (fields: Partial<SettingsFile> = {}): SettingsFile => ({
    formatVersion: 5,
    cats: [],
    ...fields,
});
