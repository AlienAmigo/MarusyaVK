// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryState } from './QueryState';

afterEach(cleanup);

describe('QueryState', () => {
  it('shows an accessible loading state instead of content', () => {
    const { container } = render(
      <QueryState isLoading loadingText="Загрузка фильмов">
        <div>Фильмы</div>
      </QueryState>
    );

    expect(screen.getByRole('status').textContent).toContain('Загрузка фильмов');
    expect(container.querySelector('svg')).not.toBeNull();
    expect(screen.queryByText('Фильмы')).toBeNull();
  });

  it('shows an API error and calls retry', () => {
    const handleRetry = vi.fn();
    render(
      <QueryState isLoading={false} error="Network error" onRetry={handleRetry}>
        <div>Фильмы</div>
      </QueryState>
    );

    expect(screen.getByRole('alert').textContent).toContain('Network error');
    expect(screen.queryByText('Фильмы')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('shows an explicit empty state with retry', () => {
    const handleRetry = vi.fn();
    render(
      <QueryState isLoading={false} isEmpty emptyText="Список фильмов пуст" onRetry={handleRetry}>
        <div>Фильмы</div>
      </QueryState>
    );

    expect(screen.getByRole('status').textContent).toContain('Список фильмов пуст');
    expect(screen.queryByText('Фильмы')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('renders children when there are no loading, error or empty states', () => {
    render(
      <QueryState isLoading={false} isEmpty={false}>
        <div>Фильмы</div>
      </QueryState>
    );

    expect(screen.getByText('Фильмы')).toBeTruthy();
  });
});
