import { render } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { SettingsView } from '../SettingsView';

type SettingsViewProps = ComponentProps<typeof SettingsView>;
// What the view takes of the settings screen's values.
type SettingsShown = Omit<SettingsViewProps, 'cat' | 'onBack' | 'onRemove'>;

const NOTHING_SERVED = { pellets: [], wetFoods: [] };

export const aPelletsGroup = (fields: Partial<SettingsShown['pelletsGroup']> = {}): SettingsShown['pelletsGroup'] => ({
    pellets: [],
    foodsCalories: [],
    guideCalories: [],
    pelletsToAdd: [],
    onAddPellets: vi.fn(),
    onRemovePellets: vi.fn(),
    onSetDailyGrams: vi.fn(),
    onSetPercentOfTarget: vi.fn(),
    onChooseColumn: vi.fn(),
    onChooseServingTime: vi.fn(),
    ...fields,
});

export const aWetFoodGroup = (fields: Partial<SettingsShown['wetFoodGroup']> = {}): SettingsShown['wetFoodGroup'] => ({
    wetFoods: [],
    isCanStepLineShown: false,
    foodsCalories: [],
    guideCalories: [],
    wetFoodsToAdd: [],
    onAddWetFood: vi.fn(),
    onRemoveWetFood: vi.fn(),
    onChooseColumn: vi.fn(),
    onChooseServingTime: vi.fn(),
    onStepCans: vi.fn(),
    ...fields,
});

export const aCalorieTargetField = (
    fields: Partial<SettingsShown['calorieTargetField']> = {},
): SettingsShown['calorieTargetField'] => ({
    calorieTarget: undefined,
    suggestion: { status: 'unavailable' },
    onChange: vi.fn(),
    onUseSuggestion: vi.fn(),
    ...fields,
});

export const aMorningShareSlider = (
    fields: Partial<SettingsShown['morningShareSlider']> = {},
): SettingsShown['morningShareSlider'] => ({
    morningShare: 35,
    ends: { morning: '35%', evening: '65%' },
    isDisabled: false,
    onChange: vi.fn(),
    ...fields,
});

// The settings the view is given, every handler a spy.
export const aSettingsScreenValues = (fields: Partial<SettingsShown> = {}): SettingsShown => ({
    heading: 'Cat A',
    meals: { kind: 'served', ration: { kind: 'no-food' }, morning: NOTHING_SERVED, evening: NOTHING_SERVED },
    day: undefined,
    calorieTargetField: aCalorieTargetField(),
    onSetMeasuredWeight: vi.fn(),
    onRename: vi.fn(),
    pelletsGroup: aPelletsGroup(),
    morningShareSlider: aMorningShareSlider(),
    wetFoodGroup: aWetFoodGroup(),
    ...fields,
});

interface RenderOptions {
    onBack?: () => void;
    onRemove?: () => void;
}

// The view drawn with the settings given for Cat A, at 12.4 lb.
export const renderSettingsView = (
    settings: SettingsShown,
    { onBack = vi.fn(), onRemove = vi.fn() }: RenderOptions = {},
) =>
    render(
        <SettingsView
            cat={aCat({ name: 'Cat A', measuredWeightLb: 12.4 })}
            {...settings}
            onBack={onBack}
            onRemove={onRemove}
        />,
    );
