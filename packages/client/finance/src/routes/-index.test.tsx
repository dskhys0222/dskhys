import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBudgetStore } from '@/features/budget/store/budgetStore';
import { Route } from './index';

vi.mock('@tanstack/react-router', () => ({
    createFileRoute: () => (options: unknown) => ({ options }),
    useNavigate: () => vi.fn(),
}));

const App = Route.options.component as React.ComponentType;

describe('予算ページ', () => {
    beforeEach(() => {
        localStorage.clear();
        useBudgetStore.setState({ items: [] });
    });

    it('should add items consecutively without a validation error', async () => {
        render(<App />);
        const input = screen.getByRole<HTMLInputElement>('textbox', {
            name: '管理対象',
        });

        for (const name of ['食費', '旅行', '趣味']) {
            fireEvent.change(input, { target: { value: name } });
            fireEvent.click(screen.getByRole('button', { name: '追加' }));
            await screen.findByRole('group', { name });
            await waitFor(() => expect(input.value).toBe(''));
        }

        expect(
            useBudgetStore.getState().items.map((item) => item.name)
        ).toEqual(['食費', '旅行', '趣味']);
        expect(screen.queryByText('管理対象を入力してください')).toBeNull();
    });
});
