// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouteErrorBoundary } from './RouteErrorBoundary';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const BrokenRoute = () => {
  throw new Error('Render failed');
};

const Navigation = () => {
  const navigate = useNavigate();

  return <button onClick={() => navigate(-1)}>Назад</button>;
};

describe('RouteErrorBoundary', () => {
  it('resets the fallback on navigation, including browser Back', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/working', '/broken']} initialIndex={1}>
        <Navigation />
        <RouteErrorBoundary>
          <Routes>
            <Route path="/working" element={<div>Рабочая страница</div>} />
            <Route path="/broken" element={<BrokenRoute />} />
          </Routes>
        </RouteErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert').textContent).toContain('Не удалось отобразить страницу');

    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));

    expect(screen.getByText('Рабочая страница')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the home link working when a route fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/broken']}>
        <RouteErrorBoundary>
          <Routes>
            <Route path="/" element={<div>Главная страница</div>} />
            <Route path="/broken" element={<BrokenRoute />} />
          </Routes>
        </RouteErrorBoundary>
      </MemoryRouter>
    );

    const homeLink = screen.getByRole('link', { name: 'На главную' });
    expect(homeLink.getAttribute('href')).toBe('/');
    fireEvent.click(homeLink);

    expect(screen.getByText('Главная страница')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('remounts the route on retry so its data request runs again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const loadRouteData = vi.fn((): Promise<string> => Promise.resolve('Данные загружены'));
    loadRouteData.mockRejectedValueOnce(new Error('Request failed'));

    type DataResult = { data: string; error?: never } | { data?: never; error: Error };

    const DataRoute = () => {
      const [result, setResult] = useState<DataResult | null>(null);

      useEffect(() => {
        let active = true;

        loadRouteData().then(
          data => {
            if (active) {
              setResult({ data });
            }
          },
          (error: unknown) => {
            if (active) {
              setResult({ error: error instanceof Error ? error : new Error('Request failed') });
            }
          }
        );

        return () => {
          active = false;
        };
      }, []);

      if (result?.error) {
        throw result.error;
      }

      return <div>{result?.data ?? 'Загрузка данных'}</div>;
    };

    render(
      <MemoryRouter initialEntries={['/data']}>
        <RouteErrorBoundary>
          <Routes>
            <Route path="/data" element={<DataRoute />} />
          </Routes>
        </RouteErrorBoundary>
      </MemoryRouter>
    );

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(loadRouteData).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Попробовать снова' }));

    expect(await screen.findByText('Данные загружены')).toBeTruthy();
    expect(loadRouteData).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
