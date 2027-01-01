import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import type { SettingsScreenValues } from '../../useSettingsScreen/useSettingsScreen';
import { SettingsView } from '../SettingsView';

const NOTHING_SERVED = { pellets: [], wetFoods: [] };

export const aPelletsGroup = (
    fields: Partial<SettingsScreenValues['pelletsGroup']> = {},
): SettingsScreenValues['pelletsGroup'] => ({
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

export const aWetFoodGroup = (
    fields: Partial<SettingsScreenValues['wetFoodGroup']> = {},
): SettingsScreenValues['wetFoodGroup'] => ({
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

// The settings the view is given, every handler a spy.

export const aSettingsScreenValues = (fields: Partial<SettingsScreenValues> = {}): SettingsScreenValues => ({
    heading: 'Cat A',
    meals: { kind: 'served', ration: { kind: 'no-food' }, morning: NOTHING_SERVED, evening: NOTHING_SERVED },
    day: undefined,
    calorieSuggestions: { guideCalories: [], target: { status: 'unavailable' } },
    handleUseCalorieSuggestion: vi.fn(),
    handleSetMeasuredWeight: vi.fn(),
    handleSetCalorieTarget: vi.fn(),
    handleRename: vi.fn(),
    pelletsGroup: aPelletsGroup(),
    morningShareEnds: { morning: '50%', evening: '50%' },
    isSplitByMorningShare: true,
    handleSetMorningShare: vi.fn(),
    wetFoodGroup: aWetFoodGroup(),
    ...fields,
});

interface RenderOptions {
    onBack?: () => void;
    onRemove?: () => void;
    calorieTarget?: number;
}

// The view drawn with the settings given for Cat A: 12.4 lb, a Morning share of 35%.
export const renderSettingsView = (
    settings: SettingsScreenValues,
    { onBack = vi.fn(), onRemove = vi.fn(), calorieTarget }: RenderOptions = {},
) =>
    render(
        <SettingsView
            cat={aCat({
                name: 'Cat A',
                morningShare: 35,
                measuredWeightLb: 12.4,
                calorieTarget,
            })}
            settings={settings}
            onBack={onBack}
            onRemove={onRemove}
        />,
    );
