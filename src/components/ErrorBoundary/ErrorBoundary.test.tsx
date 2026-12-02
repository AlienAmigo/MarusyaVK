// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('shows recovery UI and renders the child again after reset', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    const handleReset = vi.fn();
    const Child = () => {
      if (shouldThrow) {
        throw new Error('Render failed');
      }

      return <div>Контент восстановлен</div>;
    };

    render(
      <MemoryRouter>
        <ErrorBoundary onReset={handleReset}>
          <Child />
        </ErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert').textContent).toContain('Не удалось отобразить страницу');
    expect(screen.getByRole('link', { name: 'На главную' }).getAttribute('href')).toBe('/');

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Попробовать снова' }));

    expect(handleReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Контент восстановлен')).toBeTruthy();
  });
});
