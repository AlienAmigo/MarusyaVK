// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IMovie } from '@types';
import type { User } from '@services/authService';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import { LikeButton, type ILikeButtonProps } from './LikeButton';

const { postMock, deleteMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock('@services/axiosInstance', () => ({
  default: { post: postMock, delete: deleteMock },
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

const createMovie = (id: number): IMovie => ({
  id,
  title: `Movie ${id}`,
  originalTitle: `Movie ${id}`,
  language: 'en',
  releaseYear: 2024,
  releaseDate: '2024-01-01',
  genres: ['drama'],
  plot: 'Plot',
  runtime: 90,
  budget: '',
  revenue: '',
  homepage: '',
  status: 'released',
  posterUrl: '',
  backdropUrl: '',
  trailerUrl: '',
  trailerYouTubeId: '',
  tmdbRating: 8,
  searchL: `movie ${id}`,
  keywords: [],
  countriesOfOrigin: [],
  languages: ['en'],
  cast: [],
  director: '',
  production: '',
  awardsSummary: '',
});

const renderLikeButton = (props: ILikeButtonProps, favoriteIds: number[] = []) => {
  const user: User = {
    id: 1,
    email: 'user@example.com',
    name: 'Test',
    surname: 'User',
    favorites: favoriteIds,
  };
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

  render(
    <Provider store={store}>
      <MemoryRouter>
        <LikeButton {...props} />
      </MemoryRouter>
    </Provider>
  );

  return store;
};

afterEach(() => {
  cleanup();
  postMock.mockReset();
  deleteMock.mockReset();
});

describe('LikeButton favorite mutations', () => {
  it('prevents double submission and exposes pending, state and standard button props', async () => {
    const addition = createDeferred<{ data: IMovie }>();
    postMock.mockReturnValue(addition.promise);
    const handleClick = vi.fn();
    const store = renderLikeButton({
      movieId: 2,
      className: 'custom-like',
      title: 'Favorite movie',
      name: 'favorite',
      onClick: handleClick,
    });
    const button = screen.getByRole('button', { name: 'Добавить в избранное' });

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.className).toContain('custom-like');
    expect(button.getAttribute('title')).toBe('Favorite movie');
    expect(button.getAttribute('name')).toBe('favorite');
    expect(button.hasAttribute('movieId')).toBe(false);

    fireEvent.click(button);

    expect(button).toHaveProperty('disabled', true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(button);
    expect(postMock).toHaveBeenCalledTimes(1);
    expect(handleClick).toHaveBeenCalledTimes(1);

    addition.resolve({ data: createMovie(2) });

    await waitFor(() => {
      expect(button.getAttribute('aria-pressed')).toBe('true');
    });
    expect(screen.getByRole('button', { name: 'Удалить из избранного' })).toBe(button);
    expect(button).toHaveProperty('disabled', false);
    expect(button.getAttribute('aria-busy')).toBe('false');
    expect(store.getState().auth.favorites).toEqual([2]);
    expect(store.getState().favorites.items.map(item => item.id)).toEqual([2]);
  });

  it('shows an accessible per-item error and re-enables the button', async () => {
    postMock.mockRejectedValue(new Error('Network error'));
    renderLikeButton({ movieId: 2 });
    const button = screen.getByRole('button', { name: 'Добавить в избранное' });

    fireEvent.click(button);

    const error = await screen.findByRole('alert');
    expect(error.textContent).toBe('Ошибка добавления в избранное');
    expect(button.getAttribute('aria-describedby')).toBe(error.id);
    expect(button).toHaveProperty('disabled', false);
    expect(button.getAttribute('aria-busy')).toBe('false');
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('prevents a concurrent removal for an already liked movie', async () => {
    const removal = createDeferred<{ data: Record<string, never> }>();
    deleteMock.mockReturnValue(removal.promise);
    const store = renderLikeButton({ movieId: 2 }, [2]);
    const button = screen.getByRole('button', { name: 'Удалить из избранного' });

    fireEvent.click(button);
    fireEvent.click(button);

    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(button).toHaveProperty('disabled', true);
    expect(button.getAttribute('aria-busy')).toBe('true');

    removal.resolve({ data: {} });

    await waitFor(() => {
      expect(button.getAttribute('aria-pressed')).toBe('false');
    });
    expect(store.getState().auth.favorites).toEqual([]);
    expect(store.getState().favorites.items).toEqual([]);
  });
});
