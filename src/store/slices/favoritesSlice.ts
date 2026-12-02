import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { FAVORITES_URL } from '@config';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import axiosInstance from '@services/axiosInstance';
import type { IMovie } from '@types';
import { authSlice, checkAuth, login, logout, register, type AuthState } from './authSlice';

type CompletedFavoriteMutation =
  | {
      revision: number;
      movieId: number;
      operation: 'add';
      movie: IMovie;
    }
  | {
      revision: number;
      movieId: number;
      operation: 'remove';
    };

export interface FavoritesState {
  items: IMovie[];
  isLoading: boolean;
  error: string | null;
  activeFetchRequestId: string | null;
  fetchMutationRevision: number | null;
  mutationRevision: number;
  completedMutations: CompletedFavoriteMutation[];
  pendingIds: number[];
  itemErrors: Record<number, string>;
  mutationRequestIds: Record<number, string>;
}

interface FavoritesThunkConfig {
  state: { auth: AuthState; favorites: FavoritesState };
  rejectValue: string;
}

const initialState: FavoritesState = {
  items: [],
  isLoading: false,
  error: null,
  activeFetchRequestId: null,
  fetchMutationRevision: null,
  mutationRevision: 0,
  completedMutations: [],
  pendingIds: [],
  itemErrors: {},
  mutationRequestIds: {},
};

const resetFavorites = (state: FavoritesState) => {
  state.items = [];
  state.isLoading = false;
  state.error = null;
  state.activeFetchRequestId = null;
  state.fetchMutationRevision = null;
  state.mutationRevision = 0;
  state.completedMutations = [];
  state.pendingIds = [];
  state.itemErrors = {};
  state.mutationRequestIds = {};
};

const startMutation = (state: FavoritesState, movieId: number, requestId: string) => {
  if (!state.pendingIds.includes(movieId)) {
    state.pendingIds.push(movieId);
  }

  state.mutationRequestIds[movieId] = requestId;
  delete state.itemErrors[movieId];
};

const finishMutation = (state: FavoritesState, movieId: number) => {
  state.pendingIds = state.pendingIds.filter(id => id !== movieId);
  delete state.mutationRequestIds[movieId];
};

const reconcileFavorites = (
  items: IMovie[],
  completedMutations: readonly CompletedFavoriteMutation[],
  sinceRevision: number
) =>
  completedMutations.reduce<IMovie[]>((reconciledItems, mutation) => {
    if (mutation.revision <= sinceRevision) return reconciledItems;

    if (mutation.operation === 'add') {
      return reconciledItems.some(item => item.id === mutation.movieId)
        ? reconciledItems
        : [...reconciledItems, mutation.movie];
    }

    return reconciledItems.filter(item => item.id !== mutation.movieId);
  }, items);

export const fetchFavorites = createAsyncThunk<IMovie[], void, FavoritesThunkConfig>(
  'favorites/fetchFavorites',
  async (_, { rejectWithValue, dispatch, getState, requestId, signal }) => {
    const accountId = getState().auth.user?.id;

    try {
      const response = await axiosInstance.get<IMovie[]>(FAVORITES_URL, { signal });
      const state = getState();

      if (
        !signal.aborted &&
        accountId !== undefined &&
        state.favorites.activeFetchRequestId === requestId &&
        state.auth.isAuthenticated &&
        state.auth.user?.id === accountId
      ) {
        const items = reconcileFavorites(
          response.data,
          state.favorites.completedMutations,
          state.favorites.fetchMutationRevision ?? state.favorites.mutationRevision
        );
        dispatch(authSlice.actions.setFavorites(items.map(item => item.id)));
      }

      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка загрузки избранного'));
    }
  },
  {
    condition: (_, { getState }) => getState().favorites.activeFetchRequestId === null,
  }
);

export const addToFavorites = createAsyncThunk<IMovie, number, FavoritesThunkConfig>(
  'favorites/addToFavorites',
  async (movieId, { rejectWithValue, dispatch, getState, requestId, signal }) => {
    const accountId = getState().auth.user?.id;

    try {
      const formData = new URLSearchParams();
      formData.append('id', movieId.toString());

      const response = await axiosInstance.post<IMovie>(FAVORITES_URL, formData, {
        signal,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      if (
        !signal.aborted &&
        accountId !== undefined &&
        getState().favorites.mutationRequestIds[movieId] === requestId &&
        getState().auth.isAuthenticated &&
        getState().auth.user?.id === accountId
      ) {
        dispatch(authSlice.actions.addToFavorites(movieId));
      }

      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка добавления в избранное'));
    }
  },
  {
    condition: (movieId, { getState }) =>
      getState().favorites.mutationRequestIds[movieId] === undefined,
  }
);

export const removeFromFavorites = createAsyncThunk<number, number, FavoritesThunkConfig>(
  'favorites/removeFromFavorites',
  async (movieId, { rejectWithValue, dispatch, getState, requestId, signal }) => {
    const accountId = getState().auth.user?.id;

    try {
      await axiosInstance.delete(`${FAVORITES_URL}/${movieId}`, { signal });

      if (
        !signal.aborted &&
        accountId !== undefined &&
        getState().favorites.mutationRequestIds[movieId] === requestId &&
        getState().auth.isAuthenticated &&
        getState().auth.user?.id === accountId
      ) {
        dispatch(authSlice.actions.removeFromFavorites(movieId));
      }

      return movieId;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка удаления из избранного'));
    }
  },
  {
    condition: (movieId, { getState }) =>
      getState().favorites.mutationRequestIds[movieId] === undefined,
  }
);

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    clearFavorites: resetFavorites,
    clearError: state => {
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchFavorites.pending, (state, action) => {
        state.items = [];
        state.isLoading = true;
        state.error = null;
        state.activeFetchRequestId = action.meta.requestId;
        state.fetchMutationRevision = state.mutationRevision;
        state.completedMutations = [];
      })
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        if (state.activeFetchRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.items = reconcileFavorites(
          action.payload,
          state.completedMutations,
          state.fetchMutationRevision ?? state.mutationRevision
        );
        state.error = null;
        state.activeFetchRequestId = null;
        state.fetchMutationRevision = null;
        state.completedMutations = [];
      })
      .addCase(fetchFavorites.rejected, (state, action) => {
        if (state.activeFetchRequestId !== action.meta.requestId) return;

        if (state.mutationRevision === state.fetchMutationRevision) {
          state.items = [];
        }
        state.isLoading = false;
        state.error = action.meta.aborted ? null : (action.payload ?? 'Ошибка загрузки избранного');
        state.activeFetchRequestId = null;
        state.fetchMutationRevision = null;
        state.completedMutations = [];
      })
      .addCase(addToFavorites.pending, (state, action) => {
        startMutation(state, action.meta.arg, action.meta.requestId);
      })
      .addCase(addToFavorites.fulfilled, (state, action) => {
        const movieId = action.meta.arg;
        if (state.mutationRequestIds[movieId] !== action.meta.requestId) return;

        if (!state.items.find(item => item.id === action.payload.id)) {
          state.items.push(action.payload);
        }
        state.mutationRevision += 1;
        if (state.activeFetchRequestId !== null) {
          state.completedMutations.push({
            revision: state.mutationRevision,
            movieId,
            operation: 'add',
            movie: action.payload,
          });
        }
        finishMutation(state, movieId);
      })
      .addCase(addToFavorites.rejected, (state, action) => {
        const movieId = action.meta.arg;
        if (state.mutationRequestIds[movieId] !== action.meta.requestId) return;

        finishMutation(state, movieId);
        if (!action.meta.aborted) {
          state.itemErrors[movieId] = action.payload ?? 'Ошибка добавления в избранное';
        }
      })
      .addCase(removeFromFavorites.pending, (state, action) => {
        startMutation(state, action.meta.arg, action.meta.requestId);
      })
      .addCase(removeFromFavorites.fulfilled, (state, action) => {
        const movieId = action.meta.arg;
        if (state.mutationRequestIds[movieId] !== action.meta.requestId) return;

        state.items = state.items.filter(item => item.id !== action.payload);
        state.mutationRevision += 1;
        if (state.activeFetchRequestId !== null) {
          state.completedMutations.push({
            revision: state.mutationRevision,
            movieId,
            operation: 'remove',
          });
        }
        finishMutation(state, movieId);
      })
      .addCase(removeFromFavorites.rejected, (state, action) => {
        const movieId = action.meta.arg;
        if (state.mutationRequestIds[movieId] !== action.meta.requestId) return;

        finishMutation(state, movieId);
        if (!action.meta.aborted) {
          state.itemErrors[movieId] = action.payload ?? 'Ошибка удаления из избранного';
        }
      })
      .addCase(login.pending, resetFavorites)
      .addCase(register.pending, resetFavorites)
      .addCase(logout.fulfilled, resetFavorites)
      .addCase(checkAuth.pending, resetFavorites);
  },
});

export const { clearFavorites, clearError } = favoritesSlice.actions;
export default favoritesSlice.reducer;
