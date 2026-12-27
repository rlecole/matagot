import type { Cat } from '@/domain/cat';

// Stand-ins for the Settings the page will read from Drive, set to give today's Rations.
export const SAMPLE_CATS: readonly Cat[] = [
    {
        id: 'cat-a',
        name: 'Cat A',
        referenceWeightLb: 11,
        activityLevel: 'low',
        portionSize: 80,
        morningShare: 60,
        pellets: [{ foodId: 'digestive-care', share: 100 }],
        wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
    },
    {
        id: 'cat-b',
        name: 'Cat B',
        referenceWeightLb: 13,
        activityLevel: 'low',
        portionSize: 108,
        morningShare: 60,
        pellets: [{ foodId: 'appetite-control-care', share: 100 }],
        wetFoods: [
            {
                foodId: 'satiety-support',
                column: 'Post Weight-loss Maintenance',
                morningQuarterCans: 0,
                eveningQuarterCans: 4,
            },
        ],
    },
];
