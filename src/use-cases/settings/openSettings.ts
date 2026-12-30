import type { FoodCatalog } from '@/domain/foodCatalog';
import { savedSettingsOf } from '@/domain/savedSettings';
import { type SavedSettings, type StoredSettings, UnreadableSettingsFile } from '@/domain/settingsFile';
import type { SettingsStore } from './settingsStore';

interface SettingsOpened {
    readonly saved: SavedSettings;
    readonly stored: StoredSettings;
}

// A file of an older format opens converted, and is written in the current one only at the next Save.
export const openSettings = async (store: SettingsStore, catalog: FoodCatalog): Promise<SettingsOpened> => {
    const stored = await store.load();
    const saved = savedSettingsOf(stored, catalog);
    if (saved instanceof UnreadableSettingsFile) {
        throw saved;
    }
    return { saved, stored };
};
