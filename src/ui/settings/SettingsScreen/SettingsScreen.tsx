import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { SettingsView } from '../SettingsView/SettingsView';
import { useSettingsScreen } from '../useSettingsScreen/useSettingsScreen';

interface Props {
    cat: Cat;
    catalog: FoodCatalog;
    onChange: (cat: Cat) => void;
    onBack: () => void;
    onRemove: () => void;
}

export function SettingsScreen({ cat, catalog, onChange, onBack, onRemove }: Props) {
    return (
        <SettingsView
            cat={cat}
            settings={useSettingsScreen(cat, catalog, onChange)}
            onBack={onBack}
            onRemove={onRemove}
        />
    );
}
