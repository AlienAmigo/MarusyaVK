// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOVIE_GENRES_URL } from '@config';
import Genres from './Genres';

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: { get: getMock } }));

afterEach(() => {
  cleanup();
  getMock.mockReset();
});

describe('Genres request states', () => {
  it('retries a failed request and shows an explicit empty result', async () => {
    getMock.mockRejectedValueOnce(new Error('Network error')).mockResolvedValueOnce({ data: [] });

    render(<Genres />);

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить жанры');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(screen.getByText('Список жанров пока пуст.')).toBeTruthy();
    });
    expect(getMock).toHaveBeenCalledTimes(2);
    expect(getMock).toHaveBeenNthCalledWith(
      2,
      MOVIE_GENRES_URL,
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it('renders named genre links before their posters finish loading', async () => {
    let resolvePoster!: (value: { data: unknown[] }) => void;
    const posterPromise = new Promise<{ data: unknown[] }>(resolve => {
      resolvePoster = resolve;
    });

    getMock.mockImplementation((_url: string, config?: { params?: { genre?: string } }) => {
      if (!config?.params?.genre) return Promise.resolve({ data: ['drama', 'comedy'] });
      return posterPromise;
    });

    render(
      <MemoryRouter>
        <Genres />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /drama/ })).toBeTruthy();
    });
    expect(screen.getByRole('link', { name: /comedy/ })).toBeTruthy();
    expect(screen.queryByText('Изображение недоступно')).toBeNull();

    resolvePoster({ data: [{ backdropUrl: 'https://img.test/drama.jpg' }] });
    await waitFor(() => {
      expect(document.querySelector('img[src="https://img.test/drama.jpg"]')).not.toBeNull();
    });
  });
});
