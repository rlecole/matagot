import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { CatCard } from './CatCard';

const quarterIsAQuarter = { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] } as const;
const CATALOG = [
    aFood({ id: 'pellets', name: 'Some Pellets' }),
    aFood({ id: 'wet-food', name: 'Some Wet Food', kind: 'wet', canGrams: 85, guide: quarterIsAQuarter }),
    aFood({ id: 'other-wet-food', name: 'Other Wet Food', kind: 'wet', canGrams: 85, guide: quarterIsAQuarter }),
];

const PELLETS = [{ foodId: 'pellets', dailyGrams: 50 }];
const wetFood = (foodId: string, dailyQuarterCans: number): Cat['wetFoods'][number] =>
    aWetFood({ foodId, dailyQuarterCans });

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
    dailyQuarterCans = 4,
    dailyGrams = 52,
    measuredWeightLb,
}: { calorieTarget?: number; dailyQuarterCans?: number; dailyGrams?: number; measuredWeightLb?: number } = {}) =>
    aCat({
        name: 'Cat B',
        measuredWeightLb,
        morningShare: 45,
        calorieTarget,
        pellets: [{ foodId: 'appetite-control-care', dailyGrams }],
        wetFoods: [aWetFood({ foodId: 'satiety-support', column: 'Post Weight-loss Maintenance', dailyQuarterCans })],
    });

const amountsAt = (meal: 'Morning' | 'Evening') =>
    within(screen.getByRole('region', { name: meal }))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent);

describe('CatCard', () => {
    it("shows the Cat's initial, its name and what its Ration is based on", () => {
        renderCard(aCat({ name: 'bella', activityLevel: 'low' }));

        const card = screen.getByRole('article', { name: 'bella' });
        expect(within(card).getByTestId('initial').textContent).toBe('B');
        expect(within(card).getByTestId('basis').textContent).toContain('low');
    });

    it('does not show the Measured weight', () => {
        renderCard(aCat({ name: 'bella', measuredWeightLb: 12.3, pellets: PELLETS }));

        expect(screen.getByRole('article', { name: 'bella' }).textContent).not.toMatch(/12[.,]3/);
    });

    it('shows a Morning and an Evening tile, and no line, for a Cat with no Pellets and many Cans', () => {
        renderCard(aCat({ calorieTarget: 50, wetFoods: [wetFood('wet-food', 40)] }));

        expect(screen.getByRole('region', { name: 'Morning' })).toBeDefined();
        expect(screen.getByRole('region', { name: 'Evening' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('draws one block per Wet food with its daily Cans, and passes on a step of its own food', async () => {
        const onStepCans = vi.fn();
        renderCard(
            aCat({
                wetFoods: [
                    aWetFood({ foodId: 'wet-food', dailyQuarterCans: 6, servingTime: 'both' }),
                    wetFood('other-wet-food', 0),
                ],
            }),
            onStepCans,
        );

        const block = screen.getByRole('group', { name: 'Some Wet Food' });
        expect(block.textContent).toContain('1½');
        expect(screen.getAllByRole('group', { name: /Wet Food/ })).toHaveLength(2);

        await userEvent.click(within(block).getByRole('button', { name: 'Less a day' }));
        await userEvent.click(within(block).getByRole('button', { name: 'More a day' }));
        const otherBlock = screen.getByRole('group', { name: 'Other Wet Food' });
        await userEvent.click(within(otherBlock).getByRole('button', { name: 'More a day' }));

        expect(onStepCans.mock.calls).toEqual([
            [{ foodId: 'wet-food', direction: 'down' }],
            [{ foodId: 'wet-food', direction: 'up' }],
            [{ foodId: 'other-wet-food', direction: 'up' }],
        ]);
    });

    it("offers no button on the card but Edit and the Can steppers'", () => {
        renderCard(aCat({ pellets: PELLETS, wetFoods: [wetFood('wet-food', 2)] }));

        const card = screen.getByRole('article');
        expect(
            within(card)
                .getAllByRole('button')
                .map((button) => button.getAttribute('aria-label') ?? button.textContent),
        ).toEqual(['Edit', 'Less a day', 'More a day']);
        expect(within(card).queryByRole('textbox')).toBeNull();
        expect(within(card).queryByRole('slider')).toBeNull();
        expect(within(card).queryByRole('combobox')).toBeNull();
    });

    it.each([
        { case: 'it eats no Wet food', cat: aCat({ pellets: PELLETS }) },
        {
            case: 'a food has left the Food catalog',
            cat: aCat({ pellets: PELLETS, wetFoods: [wetFood('wet-food', 2), wetFood('gone-food', 2)] }),
        },
    ])('draws no Can steppers when $case', ({ cat }) => {
        renderCard(cat);

        expect(screen.queryByRole('group')).toBeNull();
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Edit']);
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
                activityLevel: 'low',
                morningShare: 45,
                pellets: [{ foodId: 'digestive-care', dailyGrams: 30 }],
                wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 2, servingTime: 'evening' })],
            }),
            morning: ['18 g Pellets Digestive Care'],
            evening: ['12 g Pellets Digestive Care', 'half a can Wet food Digestive Care Loaf in Sauce'],
            daysCalories: /^144 kcal/,
        },
        {
            cat: aCat({
                name: 'Cat B',
                activityLevel: 'low',
                morningShare: 45,
                pellets: [{ foodId: 'appetite-control-care', dailyGrams: 52 }],
                wetFoods: [
                    aWetFood({
                        foodId: 'satiety-support',
                        column: 'Post Weight-loss Maintenance',
                        dailyQuarterCans: 4,
                        servingTime: 'evening',
                    }),
                ],
            }),
            morning: ['30 g Pellets Appetite Control Care'],
            evening: [
                '22 g Pellets Appetite Control Care',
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

    it('adds no line when the Wet food alone outweighs a Meal: the tiles show its 0 g of Pellets', () => {
        const cat = aCat({
            morningShare: 50,
            pellets: [{ foodId: 'digestive-care', dailyGrams: 10 }],
            wetFoods: [aWetFood({ foodId: 'digestive-care-loaf', dailyQuarterCans: 6, servingTime: 'evening' })],
        });
        render(card(cat));

        expect(amountsAt('Morning')).toEqual(['10 g Pellets Digestive Care']);
        expect(amountsAt('Evening')).toEqual([
            '0 g Pellets Digestive Care',
            'one and a half cans Wet food Digestive Care Loaf in Sauce',
        ]);
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it.each([
        { case: 'no food', cat: aCat({ calorieTarget: 205, pellets: [], wetFoods: [] }) },
        {
            case: 'a food that has left the Food catalog',
            cat: aCat({ calorieTarget: 205, pellets: PELLETS, wetFoods: [wetFood('gone-food', 2)] }),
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

    it("reads Cat B's line: its Day's calories, against its Calorie target, and its Activity level", () => {
        render(card(catB({ calorieTarget: 222 })));

        expect(basis()).toBe('222 kcal · 100% of 222 · low activity');
    });

    it('follows the amounts with the percent of the Calorie target at once', () => {
        const { rerender } = render(card(catB({ calorieTarget: 222 })));

        rerender(card(catB({ calorieTarget: 222, dailyGrams: 48, dailyQuarterCans: 5 })));

        // 48 g x 3.302 + 106.25 g x 0.590 kcal: 221.2 kcal.
        expect(basis()).toMatch(/^221 kcal · 100% of 222 · /);
    });

    it("shows the Day's calories alone for a Cat with no Calorie target", () => {
        render(card(catB()));

        expect(basis()).toMatch(/^222 kcal · low/);
    });

    it('shows neither the Guide calories nor the Suggested calorie target of a weighed Cat', () => {
        // At 13 lb: Guide calories 215 and 177 kcal, suggested 205 kcal.
        render(card(catB({ measuredWeightLb: 13 })));
        const shown = screen.getByRole('article', { name: 'Cat B' }).textContent;

        expect(shown).not.toMatch(/215|177|205/);
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('shows no estimate mark for a Cat whose Suggested calorie target is an estimate', () => {
        // At 8 lb, below the Appetite Control Care guide's rows.
        render(card(catB({ measuredWeightLb: 8 })));

        expect(screen.getByRole('article', { name: 'Cat B' }).textContent).not.toMatch(/estimate/);
    });

    it("follows the amounts with the Day's calories alone for a Cat with no Calorie target", () => {
        const { rerender } = render(card(catB()));

        rerender(card(catB({ dailyGrams: 48, dailyQuarterCans: 5 })));

        expect(basis()).toMatch(/^221 kcal · low/);
    });
});
