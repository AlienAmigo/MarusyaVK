// @vitest-environment jsdom

import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import type { User } from '@services/authService';
import FavoritesTab from './FavoritesTab';

const { getMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock('@services/axiosInstance', () => ({
  default: { get: getMock, delete: deleteMock },
}));

interface IDeferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

const createDeferred = <T,>(): IDeferred<T> => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(promiseResolve => {
    resolve = promiseResolve;
  });

  return { promise, resolve };
};

const user: User = {
  id: 1,
  email: 'user@example.com',
  name: 'Test',
  surname: 'User',
  favorites: [1, 2],
};

const createMovie = (id: number) => ({
  id,
  title: `Movie ${id}`,
  posterUrl: `/${id}.jpg`,
});

const renderFavorites = (strictMode = false) => {
  const initialAuthState = authReducer(undefined, { type: 'test/init' });
  const store = configureStore({
    reducer: { auth: authReducer, favorites: favoritesReducer },
    preloadedState: {
      auth: {
        ...initialAuthState,
        user,
        isAuthenticated: true,
        authChecked: true,
        favorites: user.favorites,
      },
    },
  });
  const content = (
    <Provider store={store}>
      <MemoryRouter>
        <FavoritesTab />
      </MemoryRouter>
    </Provider>
  );

  render(strictMode ? <StrictMode>{content}</StrictMode> : content);

  return store;
};

afterEach(() => {
  cleanup();
  getMock.mockReset();
  deleteMock.mockReset();
});

describe('FavoritesTab item mutations', () => {
  it('keeps other items available and removes only the target without refetching', async () => {
    const removal = createDeferred<{ data: Record<string, never> }>();
    getMock.mockResolvedValue({ data: [createMovie(1), createMovie(2)] });
    deleteMock.mockReturnValue(removal.promise);
    const store = renderFavorites();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Movie 1' })).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Movie 2' })).toBeTruthy();
    });

    const firstRemoveButton = screen.getByRole('button', {
      name: 'Удалить "Movie 1" из избранного',
    });
    const secondRemoveButton = screen.getByRole('button', {
      name: 'Удалить "Movie 2" из избранного',
    });

    fireEvent.click(firstRemoveButton);

    expect(firstRemoveButton).toHaveProperty('disabled', true);
    expect(firstRemoveButton.getAttribute('aria-busy')).toBe('true');
    expect(secondRemoveButton).toHaveProperty('disabled', false);
    expect(screen.getByRole('link', { name: 'Movie 1' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Movie 2' })).toBeTruthy();

    removal.resolve({ data: {} });

    await waitFor(() => {
      expect(screen.queryByRole('link', { name: 'Movie 1' })).toBeNull();
    });

    expect(screen.getByRole('link', { name: 'Movie 2' })).toBeTruthy();
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(store.getState().auth.favorites).toEqual([2]);
    expect(store.getState().favorites.pendingIds).toEqual([]);
  });

  it('shows a local error and preserves the item after failed removal', async () => {
    getMock.mockResolvedValue({ data: [createMovie(1)] });
    deleteMock.mockRejectedValue(new Error('Network error'));
    renderFavorites();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Movie 1' })).toBeTruthy();
    });

    const removeButton = screen.getByRole('button', {
      name: 'Удалить "Movie 1" из избранного',
    });
    fireEvent.click(removeButton);

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Ошибка удаления из избранного');
    });

    expect(screen.getByRole('link', { name: 'Movie 1' })).toBeTruthy();
    expect(removeButton).toHaveProperty('disabled', false);
    expect(removeButton.getAttribute('aria-describedby')).toBe('favorite-error-1');
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it('retries list loading and shows an explicit empty result', async () => {
    getMock.mockRejectedValueOnce(new Error('Network error')).mockResolvedValueOnce({ data: [] });
    renderFavorites();

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить избранное');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(screen.getByText('Вы ещё не добавили фильмы в избранное.')).toBeTruthy();
    });
    expect(getMock).toHaveBeenCalledTimes(2);
  });

  it('deduplicates initial loading in StrictMode without leaving an aborted loader', async () => {
    const loading = createDeferred<{ data: ReturnType<typeof createMovie>[] }>();
    getMock.mockReturnValue(loading.promise);
    const store = renderFavorites(true);

    expect(getMock).toHaveBeenCalledTimes(1);
    expect(store.getState().favorites.isLoading).toBe(true);

    loading.resolve({ data: [createMovie(1)] });

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Movie 1' })).toBeTruthy();
    });
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(store.getState().favorites.isLoading).toBe(false);
    expect(store.getState().favorites.error).toBeNull();
    expect(store.getState().favorites.activeFetchRequestId).toBeNull();
  });
});
