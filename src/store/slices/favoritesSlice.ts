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
  activeRequestId: string | null;
}

interface FavoritesThunkConfig {
  state: { auth: AuthState; favorites: FavoritesState };
  rejectValue: string;
}

const initialState: FavoritesState = {
  items: [],
  isLoading: false,
  error: null,
  activeRequestId: null,
};

const resetFavorites = (state: FavoritesState) => {
  state.items = [];
  state.isLoading = false;
  state.error = null;
  state.activeRequestId = null;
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
        getState().favorites.activeRequestId === requestId &&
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
        getState().favorites.activeRequestId === requestId &&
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
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.items = action.payload;
        state.error = null;
        state.activeRequestId = null;
      })
      .addCase(fetchFavorites.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.items = [];
        state.isLoading = false;
        state.error = action.meta.aborted ? null : (action.payload ?? 'Ошибка загрузки избранного');
        state.activeRequestId = null;
      })
      .addCase(addToFavorites.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(addToFavorites.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        if (!state.items.find(item => item.id === action.payload.id)) {
          state.items.push(action.payload);
        }
        state.error = null;
        state.activeRequestId = null;
      })
      .addCase(addToFavorites.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.error = action.meta.aborted
          ? null
          : (action.payload ?? 'Ошибка добавления в избранное');
        state.activeRequestId = null;
      })
      .addCase(removeFromFavorites.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(removeFromFavorites.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.items = state.items.filter(item => item.id !== action.payload);
        state.error = null;
        state.activeRequestId = null;
      })
      .addCase(removeFromFavorites.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.error = action.meta.aborted
          ? null
          : (action.payload ?? 'Ошибка удаления из избранного');
        state.activeRequestId = null;
      })
      .addCase(login.pending, resetFavorites)
      .addCase(register.pending, resetFavorites)
      .addCase(logout.fulfilled, resetFavorites)
      .addCase(checkAuth.pending, resetFavorites);
  },
});

export const { clearFavorites, clearError } = favoritesSlice.actions;
export default favoritesSlice.reducer;
