import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { FAVORITES_URL } from '@config';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import axiosInstance from '@services/axiosInstance';
import type { IMovie } from '@types';
import { authSlice, checkAuth, login, logout, register } from './authSlice';

export interface FavoritesState {
  items: IMovie[];
  isLoading: boolean;
  error: string | null;
}

const initialState: FavoritesState = {
  items: [],
  isLoading: false,
  error: null,
};

const resetFavorites = (state: FavoritesState) => {
  state.items = [];
  state.isLoading = false;
  state.error = null;
};

export const fetchFavorites = createAsyncThunk<IMovie[], void, { rejectValue: string }>(
  'favorites/fetchFavorites',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get<IMovie[]>(FAVORITES_URL);
      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка загрузки избранного'));
    }
  }
);

export const addToFavorites = createAsyncThunk<IMovie, number, { rejectValue: string }>(
  'favorites/addToFavorites',
  async (movieId, { rejectWithValue, dispatch }) => {
    try {
      const formData = new URLSearchParams();
      formData.append('id', movieId.toString());

      const response = await axiosInstance.post<IMovie>(FAVORITES_URL, formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      dispatch(authSlice.actions.addToFavorites(movieId));
      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка добавления в избранное'));
    }
  }
);

export const removeFromFavorites = createAsyncThunk<number, number, { rejectValue: string }>(
  'favorites/removeFromFavorites',
  async (movieId, { rejectWithValue, dispatch }) => {
    try {
      await axiosInstance.delete(`${FAVORITES_URL}/${movieId}`);
      dispatch(authSlice.actions.removeFromFavorites(movieId));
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
      .addCase(fetchFavorites.pending, state => {
        state.items = [];
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
        state.error = null;
      })
      .addCase(fetchFavorites.rejected, (state, action) => {
        state.items = [];
        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка загрузки избранного';
      })
      .addCase(addToFavorites.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(addToFavorites.fulfilled, (state, action) => {
        state.isLoading = false;
        if (!state.items.find(item => item.id === action.payload.id)) {
          state.items.push(action.payload);
        }
        state.error = null;
      })
      .addCase(addToFavorites.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка добавления в избранное';
      })
      .addCase(removeFromFavorites.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(removeFromFavorites.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = state.items.filter(item => item.id !== action.payload);
        state.error = null;
      })
      .addCase(removeFromFavorites.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка удаления из избранного';
      })
      .addCase(login.pending, resetFavorites)
      .addCase(register.pending, resetFavorites)
      .addCase(logout.fulfilled, resetFavorites)
      .addCase(checkAuth.fulfilled, resetFavorites);
  },
});

export const { clearFavorites, clearError } = favoritesSlice.actions;
export default favoritesSlice.reducer;
