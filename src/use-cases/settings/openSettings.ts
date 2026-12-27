import { type SavedSettings, type StoredSettings, savedSettingsOf } from '@/domain/settingsFile';
import type { SettingsStore } from './settingsStore';

export const openSettings = async (store: SettingsStore): Promise<StoredSettings & SavedSettings> => {
    const stored = await store.load();
    return { ...savedSettingsOf(stored), ...stored };
};
