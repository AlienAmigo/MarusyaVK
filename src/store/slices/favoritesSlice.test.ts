import { describe, expect, it } from 'vitest';
import type { IMovie } from '@types';
import { checkAuth, login, logout, register } from './authSlice';
import favoritesReducer, { fetchFavorites, type FavoritesState } from './favoritesSlice';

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

const createPopulatedState = (): FavoritesState => ({
  items: [createMovie(1)],
  isLoading: false,
  error: null,
});

describe('favorites account isolation', () => {
  it('removes stale items when a new favorites request starts', () => {
    const state = favoritesReducer(createPopulatedState(), { type: fetchFavorites.pending.type });

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(true);
  });

  it('does not retain stale items after a failed favorites request', () => {
    const state = favoritesReducer(createPopulatedState(), {
      type: fetchFavorites.rejected.type,
      payload: 'Network error',
    });

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe('Network error');
  });

  it.each([
    ['login starts', login.pending.type],
    ['registration starts', register.pending.type],
    ['logout succeeds', logout.fulfilled.type],
    ['auth check completes', checkAuth.fulfilled.type],
  ])('clears account-scoped items when %s', (_, actionType) => {
    const state = favoritesReducer(createPopulatedState(), { type: actionType });

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });
});
