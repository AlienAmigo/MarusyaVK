import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import { authService } from '@services/authService';
import type { LoginData, RegisterData, User } from '@services/authService';

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authChecked: boolean;
  error: string | null;
  authCheckError: string | null;
  favorites: number[];
}

interface AuthCheckThunkConfig {
  state: { auth: AuthState };
  rejectValue: string;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  authChecked: false,
  error: null,
  authCheckError: null,
  favorites: [],
};

export const login = createAsyncThunk<User, LoginData, { rejectValue: string }>(
  'auth/login',
  async (loginData, { rejectWithValue }) => {
    try {
      return await authService.login(loginData);
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка авторизации'));
    }
  }
);

export const register = createAsyncThunk<User, RegisterData, { rejectValue: string }>(
  'auth/register',
  async (registerData, { rejectWithValue }) => {
    try {
      return await authService.register(registerData);
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка регистрации'));
    }
  }
);

export const logout = createAsyncThunk<void, void, { rejectValue: string }>(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка выхода'));
    }
  }
);

export const checkAuth = createAsyncThunk<User | null, void, AuthCheckThunkConfig>(
  'auth/checkAuth',
  async (_, { rejectWithValue }) => {
    try {
      return await authService.checkAuth();
    } catch (error: unknown) {
      return rejectWithValue(
        getApiErrorMessage(error, 'Не удалось проверить авторизацию. Повторите попытку.')
      );
    }
  },
  {
    condition: (_, { getState }) => !getState().auth.isLoading,
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: state => {
      state.error = null;
    },
    setAuthChecked: (state, action: PayloadAction<boolean>) => {
      state.authChecked = action.payload;
    },
    addToFavorites: (state, action: PayloadAction<number>) => {
      if (!state.favorites.includes(action.payload)) {
        state.favorites.push(action.payload);
      }
    },
    removeFromFavorites: (state, action: PayloadAction<number>) => {
      state.favorites = state.favorites.filter(id => id !== action.payload);
    },
    setFavorites: (state, action: PayloadAction<number[]>) => {
      state.favorites = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(login.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.authChecked = true;
        state.error = null;
        state.authCheckError = null;
        state.favorites = action.payload.favorites;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка авторизации';
        state.isAuthenticated = false;
        state.authChecked = true;
        state.user = null;
        state.favorites = [];
      })
      .addCase(register.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.authChecked = true;
        state.error = null;
        state.authCheckError = null;
        state.favorites = action.payload.favorites;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка регистрации';
        state.isAuthenticated = false;
        state.authChecked = true;
        state.user = null;
        state.favorites = [];
      })
      .addCase(logout.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(logout.fulfilled, state => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.authChecked = true;
        state.error = null;
        state.favorites = [];
      })
      .addCase(logout.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка выхода';
      })
      .addCase(checkAuth.pending, state => {
        state.isLoading = true;
        state.authCheckError = null;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = !!action.payload;
        state.authChecked = true;
        state.authCheckError = null;
        state.favorites = action.payload?.favorites ?? [];
      })
      .addCase(checkAuth.rejected, (state, action) => {
        state.isLoading = false;
        state.authChecked = true;
        state.authCheckError = action.payload ?? 'Не удалось проверить авторизацию';
      });
  },
});

export const { clearError, setAuthChecked, addToFavorites, removeFromFavorites, setFavorites } =
  authSlice.actions;
export { authSlice };
export default authSlice.reducer;
