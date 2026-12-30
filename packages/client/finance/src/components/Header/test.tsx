import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppUpdateStore } from '@/shared/appUpdate';
import { Header } from '.';

vi.mock('@tanstack/react-router', () => ({
    Link: ({ to, children }: { to: string; children: ReactNode }) => (
        <a href={to}>{children}</a>
    ),
    useLocation: () => ({ pathname: '/' }),
}));

describe('Header', () => {
    beforeEach(() => {
        useAppUpdateStore.setState({ updateReady: false });
    });
    afterEach(cleanup);

    it('should show the update button only when an update is ready', () => {
        render(<Header />);
        expect(screen.queryByRole('button', { name: '更新' })).toBeNull();

        act(() => useAppUpdateStore.setState({ updateReady: true }));

        expect(screen.getByRole('button', { name: '更新' })).toBeTruthy();
    });
});
