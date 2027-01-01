import type { CanStep } from '@/domain/cat/cans';
import type { Cat } from '@/domain/cat/cat';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { SettingsView } from '../SettingsView/SettingsView';
import { useSettingsScreen } from '../useSettingsScreen/useSettingsScreen';

interface Props {
    cat: Cat;
    catalog: FoodCatalog;
    onChange: (cat: Cat) => void;
    onStepCans: (step: CanStep) => void;
    onBack: () => void;
    onRemove: () => void;
}

export function SettingsScreen({ cat, catalog, onChange, onStepCans, onBack, onRemove }: Props) {
    return (
        <SettingsView
            cat={cat}
            settings={useSettingsScreen(cat, catalog, onChange, onStepCans)}
            onBack={onBack}
            onRemove={onRemove}
        />
    );
}
