import { expect } from 'vitest';
import { DomainError } from '../domainError';
import type { FoodCatalog } from '../foodCatalog';
import { savedSettingsOf } from '../savedSettings';
import type { SavedSettings, StoredSettings } from '../settingsFile';

export const theSavedSettings = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings => {
    const saved = savedSettingsOf(stored, catalog);
    if (saved instanceof DomainError) {
        return expect.unreachable(saved.message);
    }
    return saved;
};
