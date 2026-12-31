import type { FoodCatalog } from '../foodCatalog';
import { savedSettingsOf } from '../savedSettings';
import type { SavedSettings, StoredSettings } from '../settingsFile';
import { theValueOf } from './theValueOf';

export const theSavedSettings = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings =>
    theValueOf<SavedSettings>(savedSettingsOf(stored, catalog));
