// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOVIE_RANDOM_URL, MOVIE_TOP_10_URL } from '@config';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import Home from './Home';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: requestMock }));

const renderHome = () => {
  const store = configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });
  render(
    <Provider store={store}>
      <Home />
    </Provider>
  );
};

afterEach(() => {
  cleanup();
  requestMock.mockReset();
});

describe('Home request states', () => {
  it('shows a random-movie error and an empty Top-10 state independently', async () => {
    let randomRequests = 0;
    requestMock.mockImplementation((url: string) => {
      if (url === MOVIE_RANDOM_URL) {
        randomRequests += 1;
        return Promise.reject(new Error('Network error'));
      }

      if (url === MOVIE_TOP_10_URL) {
        return Promise.resolve({ data: [] });
      }

      return Promise.reject(new Error('Unexpected URL'));
    });

    renderHome();

    const randomError = await screen.findByRole('alert');
    expect(randomError.textContent).toContain('Не удалось загрузить случайный фильм');
    expect(screen.getByText('В списке Топ-10 пока нет фильмов.')).toBeTruthy();

    fireEvent.click(within(randomError).getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(randomRequests).toBe(2);
    });
  });

  it('retries a failed Top-10 request without hiding the random-movie state', async () => {
    let top10Requests = 0;
    requestMock.mockImplementation((url: string) => {
      if (url === MOVIE_RANDOM_URL) {
        return Promise.resolve({ data: null });
      }

      if (url === MOVIE_TOP_10_URL) {
        top10Requests += 1;
        return top10Requests === 1
          ? Promise.reject(new Error('Network error'))
          : Promise.resolve({ data: [] });
      }

      return Promise.reject(new Error('Unexpected URL'));
    });

    renderHome();

    const top10Error = await screen.findByRole('alert');
    expect(top10Error.textContent).toContain('Не удалось загрузить Топ-10');
    expect(
      screen.getByText('Случайный фильм не найден. Попробуйте обновить страницу.')
    ).toBeTruthy();

    fireEvent.click(within(top10Error).getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(screen.getByText('В списке Топ-10 пока нет фильмов.')).toBeTruthy();
    });
    expect(top10Requests).toBe(2);
  });
});
