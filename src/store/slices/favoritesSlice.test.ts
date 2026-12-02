import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { BASE_URL, FAVORITES_URL } from '@config';
import type { IMovie } from '@types';
import type { User } from '@services/authService';
import authReducer, { checkAuth, login, logout, register } from './authSlice';
import favoritesReducer, {
  addToFavorites,
  fetchFavorites,
  removeFromFavorites,
  type FavoritesState,
} from './favoritesSlice';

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
  activeFetchRequestId: null,
  fetchMutationRevision: null,
  mutationRevision: 0,
  completedMutations: [],
  pendingIds: [],
  itemErrors: {},
  mutationRequestIds: {},
});

interface IDeferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

const createDeferred = <T>(): IDeferred<T> => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(promiseResolve => {
    resolve = promiseResolve;
  });

  return { promise, resolve };
};

describe('favorites account isolation', () => {
  it('removes stale items when a new favorites request starts', () => {
    const state = favoritesReducer(
      createPopulatedState(),
      fetchFavorites.pending('fetch-request', undefined)
    );

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(true);
  });

  it('does not retain stale items after a failed favorites request', () => {
    const pendingState = favoritesReducer(
      createPopulatedState(),
      fetchFavorites.pending('fetch-request', undefined)
    );
    const state = favoritesReducer(
      pendingState,
      fetchFavorites.rejected(null, 'fetch-request', undefined, 'Network error')
    );

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe('Network error');
  });

  it.each([
    ['login starts', login.pending.type],
    ['registration starts', register.pending.type],
    ['logout succeeds', logout.fulfilled.type],
    ['auth check starts', checkAuth.pending.type],
  ])('clears account-scoped items when %s', (_, actionType) => {
    const state = favoritesReducer(createPopulatedState(), { type: actionType });

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.pendingIds).toEqual([]);
    expect(state.itemErrors).toEqual({});
    expect(state.mutationRequestIds).toEqual({});
  });

  it('ignores a stale favorites response after logout', () => {
    const pendingState = favoritesReducer(
      createPopulatedState(),
      fetchFavorites.pending('fetch-request', undefined)
    );
    const loggedOutState = favoritesReducer(pendingState, { type: logout.fulfilled.type });
    const state = favoritesReducer(
      loggedOutState,
      fetchFavorites.fulfilled([createMovie(2)], 'fetch-request', undefined)
    );

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.activeFetchRequestId).toBeNull();
  });

  it('accepts only the latest favorites response', () => {
    let state = favoritesReducer(
      createPopulatedState(),
      fetchFavorites.pending('first-request', undefined)
    );
    state = favoritesReducer(state, fetchFavorites.pending('second-request', undefined));
    state = favoritesReducer(
      state,
      fetchFavorites.fulfilled([createMovie(1)], 'first-request', undefined)
    );

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(true);

    state = favoritesReducer(
      state,
      fetchFavorites.fulfilled([createMovie(2)], 'second-request', undefined)
    );

    expect(state.items.map(item => item.id)).toEqual([2]);
    expect(state.isLoading).toBe(false);
  });

  it('tracks pending and errors independently for each movie', () => {
    let state = favoritesReducer(createPopulatedState(), addToFavorites.pending('add-request', 2));
    state = favoritesReducer(state, removeFromFavorites.pending('remove-request', 1));

    expect(state.pendingIds).toEqual([2, 1]);
    expect(state.isLoading).toBe(false);

    state = favoritesReducer(state, addToFavorites.fulfilled(createMovie(2), 'add-request', 2));

    expect(state.items.map(item => item.id)).toEqual([1, 2]);
    expect(state.pendingIds).toEqual([1]);

    state = favoritesReducer(
      state,
      removeFromFavorites.rejected(null, 'remove-request', 1, 'Remove error')
    );

    expect(state.items.map(item => item.id)).toEqual([1, 2]);
    expect(state.pendingIds).toEqual([]);
    expect(state.itemErrors[1]).toBe('Remove error');
  });

  it('accepts only the latest mutation for the same movie', () => {
    let state = favoritesReducer(
      createPopulatedState(),
      removeFromFavorites.pending('first-request', 1)
    );
    state = favoritesReducer(state, removeFromFavorites.pending('second-request', 1));
    state = favoritesReducer(state, removeFromFavorites.fulfilled(1, 'first-request', 1));

    expect(state.items.map(item => item.id)).toEqual([1]);
    expect(state.pendingIds).toEqual([1]);

    state = favoritesReducer(state, removeFromFavorites.fulfilled(1, 'second-request', 1));

    expect(state.items).toEqual([]);
    expect(state.pendingIds).toEqual([]);
  });

  it('ignores a stale favorite mutation after logout', () => {
    const pendingState = favoritesReducer(
      createPopulatedState(),
      addToFavorites.pending('add-request', 2)
    );
    const loggedOutState = favoritesReducer(pendingState, { type: logout.fulfilled.type });
    const state = favoritesReducer(
      loggedOutState,
      addToFavorites.fulfilled(createMovie(2), 'add-request', 2)
    );

    expect(state.items).toEqual([]);
    expect(state.isLoading).toBe(false);
  });
});

describe('favorites request ownership', () => {
  const server = setupServer();
  const user: User = {
    id: 1,
    email: 'user@example.com',
    name: 'Test',
    surname: 'User',
    favorites: [1],
  };

  const createAuthenticatedStore = (favoriteIds: number[]) => {
    const currentUser = { ...user, favorites: favoriteIds };
    const initialAuthState = authReducer(undefined, { type: 'test/init' });

    return configureStore({
      reducer: { auth: authReducer, favorites: favoritesReducer },
      preloadedState: {
        auth: {
          ...initialAuthState,
          user: currentUser,
          isAuthenticated: true,
          authChecked: true,
          favorites: currentUser.favorites,
        },
      },
    });
  };

  beforeAll(() => {
    server.listen();
  });

  afterEach(() => {
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  it('does not restore favorite data when a mutation finishes after logout', async () => {
    server.use(
      http.post(`${BASE_URL}${FAVORITES_URL}`, async () => {
        await delay(25);
        return HttpResponse.json(createMovie(2));
      })
    );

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

    const request = store.dispatch(addToFavorites(2));
    store.dispatch(logout.pending('logout-request', undefined));
    store.dispatch(logout.fulfilled(undefined, 'logout-request', undefined));
    await request;

    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().auth.favorites).toEqual([]);
    expect(store.getState().favorites.items).toEqual([]);
    expect(store.getState().favorites.activeFetchRequestId).toBeNull();
    expect(store.getState().favorites.pendingIds).toEqual([]);
    expect(store.getState().favorites.mutationRequestIds).toEqual({});
  });

  it('deduplicates concurrent mutations for the same movie at thunk level', async () => {
    let postRequests = 0;
    server.use(
      http.post(`${BASE_URL}${FAVORITES_URL}`, async () => {
        postRequests += 1;
        await delay(25);
        return HttpResponse.json(createMovie(2));
      })
    );
    const store = createAuthenticatedStore([1]);

    const firstRequest = store.dispatch(addToFavorites(2));
    const duplicateRequest = store.dispatch(addToFavorites(2));
    await Promise.all([firstRequest, duplicateRequest]);

    expect(postRequests).toBe(1);
    expect(store.getState().auth.favorites).toEqual([1, 2]);
    expect(store.getState().favorites.pendingIds).toEqual([]);
  });

  it('preserves a completed addition when an older favorites response arrives', async () => {
    const favoritesResponse = createDeferred<Response>();
    server.use(
      http.get(`${BASE_URL}${FAVORITES_URL}`, () => favoritesResponse.promise),
      http.post(`${BASE_URL}${FAVORITES_URL}`, () => HttpResponse.json(createMovie(2)))
    );
    const store = createAuthenticatedStore([1]);

    const fetchRequest = store.dispatch(fetchFavorites());
    await store.dispatch(addToFavorites(2));
    favoritesResponse.resolve(HttpResponse.json([createMovie(1)]));
    await fetchRequest;

    expect(store.getState().favorites.items.map(item => item.id)).toEqual([1, 2]);
    expect(store.getState().auth.favorites).toEqual([1, 2]);
    expect(store.getState().favorites.isLoading).toBe(false);
    expect(store.getState().favorites.completedMutations).toEqual([]);
  });

  it('preserves a completed removal when an older favorites response arrives', async () => {
    const favoritesResponse = createDeferred<Response>();
    server.use(
      http.get(`${BASE_URL}${FAVORITES_URL}`, () => favoritesResponse.promise),
      http.delete(`${BASE_URL}${FAVORITES_URL}/1`, () => HttpResponse.json({}))
    );
    const store = createAuthenticatedStore([1, 2]);

    const fetchRequest = store.dispatch(fetchFavorites());
    await store.dispatch(removeFromFavorites(1));
    favoritesResponse.resolve(HttpResponse.json([createMovie(1), createMovie(2)]));
    await fetchRequest;

    expect(store.getState().favorites.items.map(item => item.id)).toEqual([2]);
    expect(store.getState().auth.favorites).toEqual([2]);
    expect(store.getState().favorites.isLoading).toBe(false);
    expect(store.getState().favorites.completedMutations).toEqual([]);
  });
});
