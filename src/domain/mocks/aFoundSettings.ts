import type { ReadSettingsFile, StoredSettings } from '@/domain/settingsFile/settingsFile';

export const aFoundSettings = (settingsFile: ReadSettingsFile): StoredSettings => ({
    kind: 'found',
    settingsFile,
    revision: 'revision-1',
    isOneOfSeveral: false,
    modifiedAt: new Date('2026-12-01'),
});
