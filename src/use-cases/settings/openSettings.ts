import { EMPTY_SETTINGS_FILE, type SettingsFile } from '@/domain/settingsFile';
import type { SettingsStore, StoredSettings } from './settingsStore';

type OpenedSettings =
    | Exclude<StoredSettings, { kind: 'none' }>
    // No file yet: the Owner starts from an empty Settings file, created at the first save.
    | { readonly kind: 'none'; readonly settingsFile: SettingsFile };

export const openSettings = async (store: SettingsStore): Promise<OpenedSettings> => {
    const stored = await store.load();
    return stored.kind === 'none' ? { kind: 'none', settingsFile: EMPTY_SETTINGS_FILE } : stored;
};
