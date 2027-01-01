import { theValueOf } from '@/domain/mocks/theValueOf';
import type { SettingsFile } from '@/domain/settingsFile/settingsFile';
import type { SettingsStore } from '../settingsStore';

// The new revision of a Save the store accepts: a refused one fails the test.
export const theRevisionSaved = async (
    store: SettingsStore,
    settingsFile: SettingsFile,
    loadedRevision?: string,
): Promise<string> => theValueOf(await store.save(settingsFile, loadedRevision));
