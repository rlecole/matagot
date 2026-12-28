import { type SavedSettings, type StoredSettings, savedSettingsOf } from '@/domain/settingsFile';
import type { SettingsStore } from './settingsStore';

interface SettingsOpened {
    readonly saved: SavedSettings;
    readonly stored: StoredSettings;
}

export const openSettings = async (store: SettingsStore): Promise<SettingsOpened> => {
    const stored = await store.load();
    return { saved: savedSettingsOf(stored), stored };
};
