import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { aFood } from '@/domain/mocks/aFood';
import { CatCard } from './CatCard';

// One quarter-Can of either Wet food makes 25% of its Program at 11 lb, low activity.
const quarterIsAQuarter = { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] } as const;
const CATALOG = [
    aFood({ id: 'pellets', name: 'Some Pellets' }),
    aFood({ id: 'wet-food', name: 'Some Wet Food', kind: 'wet', canGrams: 85, guide: quarterIsAQuarter }),
    aFood({ id: 'other-wet-food', name: 'Other Wet Food', kind: 'wet', canGrams: 85, guide: quarterIsAQuarter }),
];

const PELLETS = [{ foodId: 'pellets', share: 100 }];
const wetFood = (foodId: string, eveningQuarterCans: number): Cat['wetFoods'][number] => ({
    foodId,
    morningQuarterCans: 0,
    eveningQuarterCans,
});

const renderCard = (cat: Cat, onStepCans = vi.fn()) =>
    render(<CatCard cat={cat} position={0} catalog={CATALOG} onEdit={vi.fn()} onStepCans={onStepCans} />);

const SHIPPED_CATALOG = parseFoodCatalog(shippedCatalog);

const basis = () => screen.getByTestId('basis').textContent;

const card = (cat: Cat) => (
    <CatCard cat={cat} position={0} catalog={SHIPPED_CATALOG} onEdit={vi.fn()} onStepCans={vi.fn()} />
);

// Cat B of the worked cases, at one Can of Satiety Support unless told otherwise.
const catB = ({
    calorieTarget,
    eveningQuarterCans = 4,
    measuredWeightLb,
}: { calorieTarget?: number; eveningQuarterCans?: number; measuredWeightLb?: number } = {}) =>
    aCat({
        name: 'Cat B',
        measuredWeightLb,
        referenceWeightLb: 13,
        portionSize: 108,
        morningShare: 60,
        calorieTarget,
        pellets: [{ foodId: 'appetite-control-care', share: 100 }],
        wetFoods: [
            {
                foodId: 'satiety-support',
                column: 'Post Weight-loss Maintenance',
                morningQuarterCans: 0,
                eveningQuarterCans,
            },
        ],
    });

const amountsAt = (meal: 'Morning' | 'Evening') =>
    within(screen.getByRole('region', { name: meal }))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent);

describe('CatCard', () => {
    it("shows the Cat's initial, its name and what its Ration is based on", () => {
        renderCard(aCat({ name: 'bella', portionSize: 80, referenceWeightLb: 11, activityLevel: 'low' }));

        const card = screen.getByRole('article', { name: 'bella' });
        expect(within(card).getByTestId('initial').textContent).toBe('B');
        const basis = within(card).getByTestId('basis').textContent;
        expect(basis).toContain('80%');
        expect(basis).toContain('11 lb');
        expect(basis).toContain('low');
    });

    it('does not show the Measured weight', () => {
        renderCard(aCat({ name: 'bella', referenceWeightLb: 11, measuredWeightLb: 12.3, pellets: PELLETS }));

        expect(screen.getByRole('article', { name: 'bella' }).textContent).not.toMatch(/12[.,]3/);
    });

    it('shows a Morning and an Evening tile, and no line, for a day within target', () => {
        renderCard(aCat({ portionSize: 80, pellets: PELLETS, wetFoods: [wetFood('wet-food', 2)] }));

        expect(screen.getByRole('region', { name: 'Morning' })).toBeDefined();
        expect(screen.getByRole('region', { name: 'Evening' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('draws one block per Wet food with its Cans at each Meal, and passes on a step of its own food', async () => {
        const onStepCans = vi.fn();
        renderCard(
            aCat({
                wetFoods: [
                    { foodId: 'wet-food', morningQuarterCans: 1, eveningQuarterCans: 6 },
                    wetFood('other-wet-food', 0),
                ],
            }),
            onStepCans,
        );

        const block = screen.getByRole('group', { name: 'Some Wet Food' });
        expect(within(block).getByRole('group', { name: 'Morning' }).textContent).toContain('¼');
        expect(within(block).getByRole('group', { name: 'Evening' }).textContent).toContain('1½');
        expect(screen.getAllByRole('group', { name: /Wet Food/ })).toHaveLength(2);

        await userEvent.click(within(block).getByRole('button', { name: 'Less in the evening' }));
        await userEvent.click(within(block).getByRole('button', { name: 'More in the morning' }));
        const otherBlock = screen.getByRole('group', { name: 'Other Wet Food' });
        await userEvent.click(within(otherBlock).getByRole('button', { name: 'More in the evening' }));

        expect(onStepCans.mock.calls).toEqual([
            [{ foodId: 'wet-food', meal: 'evening', direction: 'down' }],
            [{ foodId: 'wet-food', meal: 'morning', direction: 'up' }],
            [{ foodId: 'other-wet-food', meal: 'evening', direction: 'up' }],
        ]);
    });

    it("offers no button on the card but Edit and the Can steppers'", () => {
        renderCard(aCat({ pellets: PELLETS, wetFoods: [wetFood('wet-food', 2)] }));

        const card = screen.getByRole('article');
        expect(
            within(card)
                .getAllByRole('button')
                .map((button) => button.getAttribute('aria-label') ?? button.textContent),
        ).toEqual(['Edit', 'Less in the morning', 'More in the morning', 'Less in the evening', 'More in the evening']);
        expect(within(card).queryByRole('textbox')).toBeNull();
        expect(within(card).queryByRole('slider')).toBeNull();
        expect(within(card).queryByRole('combobox')).toBeNull();
    });

    it.each([
        { case: 'it eats no Wet food', cat: aCat({ pellets: PELLETS }) },
        {
            case: 'a food has no Program',
            cat: aCat({ referenceWeightLb: 13, pellets: PELLETS, wetFoods: [wetFood('wet-food', 2)] }),
        },
    ])('draws no Can steppers when $case', ({ cat }) => {
        renderCard(cat);

        expect(screen.queryByRole('group')).toBeNull();
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Edit']);
    });

    it("draws the Over target warning with the Day's percentage against the Portion size", () => {
        renderCard(aCat({ portionSize: 80, pellets: PELLETS, wetFoods: [wetFood('wet-food', 4)] }));

        expect(screen.getByRole('alert').textContent).toMatch(/100%.*80%/);
    });

    it('draws the no-Pellets line with the Nearest Can count it carries', () => {
        renderCard(aCat({ portionSize: 80, wetFoods: [wetFood('wet-food', 2)] }));

        const line = screen.getByRole('status').textContent;
        expect(line).toMatch(/50%.*80%/);
        expect(line).toMatch(/three quarters of a can a day.*75%/);
    });

    it('draws the no-Pellets line without a Nearest Can count when it carries none', () => {
        renderCard(aCat({ portionSize: 80, wetFoods: [wetFood('wet-food', 1), wetFood('other-wet-food', 1)] }));

        const line = screen.getByRole('status').textContent;
        expect(line).toMatch(/50%.*80%/);
        expect(line).not.toMatch(/a day/);
    });

    it('says the Nearest Can count is what is set when the day already serves it', () => {
        renderCard(aCat({ portionSize: 80, wetFoods: [wetFood('wet-food', 3)] }));

        expect(screen.getByRole('status').textContent).toContain('That is what is set.');
    });

    it('draws both Meal tiles as Nothing, then says no food is chosen yet, for a Cat with no food', () => {
        renderCard(aCat({ pellets: [], wetFoods: [] }));

        for (const meal of ['Morning', 'Evening']) {
            expect(within(screen.getByRole('region', { name: meal })).getByText('Nothing')).toBeDefined();
        }
        expect(screen.getByRole('status').textContent).toBe('No food chosen yet.');
    });

    it.each([
        {
            cat: aCat({
                name: 'Cat A',
                referenceWeightLb: 11,
                activityLevel: 'low',
                portionSize: 80,
                morningShare: 60,
                pellets: [{ foodId: 'digestive-care', share: 100 }],
                wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
            }),
            morning: ['18 g Pellets Digestive Care'],
            evening: ['12 g Pellets Digestive Care', 'half a can Wet food Digestive Care Loaf in Sauce'],
            daysCalories: /^144 kcal/,
        },
        {
            cat: aCat({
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
            }),
            morning: ['31 g Pellets Appetite Control Care'],
            evening: [
                '21 g Pellets Appetite Control Care',
                'one can Wet food Satiety Support Weight Management Thin Slices in Gravy',
            ],
            daysCalories: /^222 kcal/,
        },
    ])(
        "serves $cat.name of the worked cases today's Ration, its Day's calories first on the basis line",
        ({ cat, morning, evening, daysCalories }) => {
            render(<CatCard cat={cat} position={0} catalog={SHIPPED_CATALOG} onEdit={vi.fn()} onStepCans={vi.fn()} />);

            expect(amountsAt('Morning')).toEqual(morning);
            expect(amountsAt('Evening')).toEqual(evening);
            expect(basis()).toMatch(daysCalories);
        },
    );

    it.each([
        { case: 'no food', cat: aCat({ calorieTarget: 205, pellets: [], wetFoods: [] }) },
        {
            case: 'a food with no Program',
            cat: aCat({
                calorieTarget: 205,
                referenceWeightLb: 13,
                pellets: PELLETS,
                wetFoods: [wetFood('wet-food', 2)],
            }),
        },
    ])('shows no calories, nor the Calorie target, for a Cat with $case', ({ cat }) => {
        renderCard(cat);

        expect(basis()).not.toMatch(/kcal/);
        expect(basis()).not.toMatch(/205/);
    });

    it("shows the Day's calories against the Calorie target, in whole percent", () => {
        render(card(catB({ calorieTarget: 205 })));

        expect(basis()).toMatch(/^222 kcal · 108% of 205 · /);
    });

    it('follows the Can steppers with the percent of the Calorie target at once', () => {
        const { rerender } = render(card(catB({ calorieTarget: 222 })));
        expect(basis()).toMatch(/^222 kcal · 100% of 222 · /);

        rerender(card(catB({ calorieTarget: 222, eveningQuarterCans: 5 })));

        // The Pellets fall to 47 g: 47 g x 3.302 + 106.25 g x 0.590 kcal.
        expect(basis()).toMatch(/^218 kcal · 98% of 222 · /);
    });

    it("shows the Day's calories alone for a Cat with no Calorie target", () => {
        render(card(catB()));

        expect(basis()).toMatch(/^222 kcal · 108% portion/);
    });

    it('shows neither the Guide calories nor the Suggested calorie target of a weighed Cat', () => {
        // At 13 lb: Guide calories 215 and 177 kcal, suggested 205 kcal.
        render(card(catB({ measuredWeightLb: 13 })));
        const shown = screen.getByRole('article', { name: 'Cat B' }).textContent;

        expect(shown).not.toMatch(/215|177|205/);
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it("follows the Can steppers with the Day's calories alone for a Cat with no Calorie target", () => {
        const { rerender } = render(card(catB()));

        rerender(card(catB({ eveningQuarterCans: 5 })));

        expect(basis()).toMatch(/^218 kcal · \d+% portion/);
    });
});
