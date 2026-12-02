import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { FAVORITES_URL } from '@config';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import axiosInstance from '@services/axiosInstance';
import type { IMovie } from '@types';
import { authSlice, checkAuth, login, logout, register, type AuthState } from './authSlice';

export interface FavoritesState {
  items: IMovie[];
  isLoading: boolean;
  error: string | null;
  activeFetchRequestId: string | null;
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
  pendingIds: [],
  itemErrors: {},
  mutationRequestIds: {},
};

const resetFavorites = (state: FavoritesState) => {
  state.items = [];
  state.isLoading = false;
  state.error = null;
  state.activeFetchRequestId = null;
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

export const fetchFavorites = createAsyncThunk<IMovie[], void, FavoritesThunkConfig>(
  'favorites/fetchFavorites',
  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await axiosInstance.get<IMovie[]>(FAVORITES_URL, { signal });
      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка загрузки избранного'));
    }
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
      })
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        if (state.activeFetchRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.items = action.payload;
        state.error = null;
        state.activeFetchRequestId = null;
      })
      .addCase(fetchFavorites.rejected, (state, action) => {
        if (state.activeFetchRequestId !== action.meta.requestId) return;

        state.items = [];
        state.isLoading = false;
        state.error = action.meta.aborted ? null : (action.payload ?? 'Ошибка загрузки избранного');
        state.activeFetchRequestId = null;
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
