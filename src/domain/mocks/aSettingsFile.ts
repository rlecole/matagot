import type { SettingsFile } from '@/domain/settingsFile/settingsFile';

export const aSettingsFile = (fields: Partial<SettingsFile> = {}): SettingsFile => ({
    formatVersion: 7,
    cats: [],
    ...fields,
});
