import { type SavedSettings, savedSettingsOf } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from './settingsStore';

type OpenedSettings = Exclude<StoredSettings, { kind: 'none' }> | ({ readonly kind: 'none' } & SavedSettings);

export const openSettings = async (store: SettingsStore): Promise<OpenedSettings> => {
    const stored = await store.load();
    return stored.kind === 'none' ? { kind: 'none', ...savedSettingsOf(stored) } : stored;
};
