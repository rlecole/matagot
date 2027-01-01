import type { ComponentProps } from 'react';
import { vi } from 'vitest';
import type { CalorieTargetField } from '../CalorieTargetField/CalorieTargetField';

export const aCalorieTargetField = (
    fields: Partial<ComponentProps<typeof CalorieTargetField>> = {},
): ComponentProps<typeof CalorieTargetField> => ({
    calorieTarget: undefined,
    suggestion: { status: 'unavailable' },
    onChange: vi.fn(),
    onUseSuggestion: vi.fn(),
    ...fields,
});
