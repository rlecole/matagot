import { savedSettingsOf } from '@/domain/settingsFile/savedSettings';
import type { SavedSettings, StoredSettings } from '@/domain/settingsFile/settingsFile';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { theValueOf } from './theValueOf';

export const theSavedSettings = (stored: StoredSettings, catalog: FoodCatalog): SavedSettings =>
    theValueOf<SavedSettings>(savedSettingsOf(stored, catalog));
