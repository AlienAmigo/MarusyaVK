// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxiosRequestConfig } from 'axios';
import Genre from './Genre';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: requestMock }));

const requests: string[] = [];

const createMovie = (id: number) => ({
  id,
  title: `Movie ${id}`,
  posterUrl: `/${id}.jpg`,
});

const getParam = (params: unknown, key: string): unknown => {
  if (typeof params !== 'object' || params === null || !(key in params)) {
    return undefined;
  }

  return Reflect.get(params, key);
};

const waitForMovie = async (id: number) => {
  await waitFor(() => {
    expect(document.querySelector(`a[href="/film/${id}"]`)).not.toBeNull();
  });
};

const GenreNavigation = () => {
  const navigate = useNavigate();

  return <button onClick={() => navigate('/genre/comedy')}>Сменить жанр</button>;
};

afterEach(() => {
  cleanup();
  requestMock.mockReset();
  requests.length = 0;
});

describe('Genre route state', () => {
  it('deduplicates pages and resets collection and pagination on genre change', async () => {
    requestMock.mockImplementation((_url: string, config?: AxiosRequestConfig) => {
      const genre = String(getParam(config?.params, 'genre'));
      const page = String(getParam(config?.params, 'page'));
      requests.push(`${genre}:${page}`);

      if (genre === 'drama' && page === '1') {
        return Promise.resolve({ data: [createMovie(1)] });
      }

      if (genre === 'drama' && page === '2') {
        return Promise.resolve({ data: [createMovie(1), createMovie(2), createMovie(2)] });
      }

      if (genre === 'comedy' && page === '1') {
        return Promise.resolve({ data: [createMovie(3)] });
      }

      return Promise.resolve({ data: [] });
    });

    render(
      <MemoryRouter initialEntries={['/genre/drama']}>
        <GenreNavigation />
        <Routes>
          <Route path="/genre/:genre" element={<Genre />} />
        </Routes>
      </MemoryRouter>
    );

    await waitForMovie(1);
    fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }));
    await waitForMovie(2);

    expect(document.querySelectorAll('a[href="/film/1"]')).toHaveLength(1);
    expect(document.querySelectorAll('a[href="/film/2"]')).toHaveLength(1);
    expect(requests).toContain('drama:2');

    fireEvent.click(screen.getByRole('button', { name: 'Сменить жанр' }));

    await waitFor(() => {
      expect(document.querySelector('a[href="/film/1"]')).toBeNull();
      expect(document.querySelector('a[href="/film/2"]')).toBeNull();
    });

    await waitForMovie(3);

    expect(document.querySelector('a[href="/film/1"]')).toBeNull();
    expect(document.querySelector('a[href="/film/2"]')).toBeNull();
    expect(requests.filter(request => request.startsWith('comedy:'))).toEqual(['comedy:1']);
  });

  it('keeps loaded movies and retries a failed next page without changing the page', async () => {
    requestMock.mockImplementation((_url: string, config?: AxiosRequestConfig) => {
      const page = String(getParam(config?.params, 'page'));
      requests.push(page);

      if (page === '1') {
        return Promise.resolve({ data: [createMovie(1)] });
      }

      if (requests.filter(request => request === '2').length === 1) {
        return Promise.reject(new Error('Network error'));
      }

      return Promise.resolve({ data: [createMovie(2)] });
    });

    render(
      <MemoryRouter initialEntries={['/genre/drama']}>
        <Routes>
          <Route path="/genre/:genre" element={<Genre />} />
        </Routes>
      </MemoryRouter>
    );

    await waitForMovie(1);
    fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain(
        'Не удалось загрузить следующую страницу'
      );
    });
    expect(document.querySelector('a[href="/film/1"]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitForMovie(2);

    expect(document.querySelector('a[href="/film/1"]')).not.toBeNull();
    expect(requests).toEqual(['1', '2', '2']);
  });

  it('shows request error and empty states with retry', async () => {
    requestMock
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: [] });

    render(
      <MemoryRouter initialEntries={['/genre/drama']}>
        <Routes>
          <Route path="/genre/:genre" element={<Genre />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить фильмы жанра');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(screen.getByText('В этом жанре пока нет фильмов.')).toBeTruthy();
    });
    expect(requestMock).toHaveBeenCalledTimes(2);
  });
});
