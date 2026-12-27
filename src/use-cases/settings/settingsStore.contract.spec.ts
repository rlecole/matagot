import { memorySettingsStore } from '@/infrastructure/memory/memorySettingsStore';
import { settingsStoreContract } from './mocks/settingsStoreContract';

settingsStoreContract('memorySettingsStore', (setup) => {
    const store = memorySettingsStore(setup);
    return { store, addFile: store.addFile };
});
