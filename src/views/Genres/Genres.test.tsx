// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
});
