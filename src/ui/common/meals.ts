import type { Meal } from '@/domain/ration/servingTime';

export const MEALS = {
    morning: { icon: '☀︎', name: 'Morning' },
    evening: { icon: '☾', name: 'Evening' },
} as const satisfies Record<Meal, { icon: string; name: string }>;
