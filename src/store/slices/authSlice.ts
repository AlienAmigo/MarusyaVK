import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import { authService } from '@services/authService';
import type { LoginData, RegisterData, User } from '@services/authService';

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthChecking: boolean;
  authChecked: boolean;
  error: string | null;
  authCheckError: string | null;
  favorites: number[];
  activeRequestId: string | null;
  authCheckRequestId: string | null;
}

interface AuthCheckThunkConfig {
  state: { auth: AuthState };
  rejectValue: string;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isAuthChecking: false,
  authChecked: false,
  error: null,
  authCheckError: null,
  favorites: [],
  activeRequestId: null,
  authCheckRequestId: null,
};

export const login = createAsyncThunk<User, LoginData, { rejectValue: string }>(
  'auth/login',
  async (loginData, { rejectWithValue, signal }) => {
    try {
      return await authService.login(loginData, signal);
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка авторизации'));
    }
  }
);

export const register = createAsyncThunk<User, RegisterData, { rejectValue: string }>(
  'auth/register',
  async (registerData, { rejectWithValue, signal }) => {
    try {
      return await authService.register(registerData, signal);
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка регистрации'));
    }
  }
);

export const logout = createAsyncThunk<void, void, { rejectValue: string }>(
  'auth/logout',
  async (_, { rejectWithValue, signal }) => {
    try {
      await authService.logout(signal);
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, 'Ошибка выхода'));
    }
  }
);

export const checkAuth = createAsyncThunk<User | null, void, AuthCheckThunkConfig>(
  'auth/checkAuth',
  async (_, { rejectWithValue, signal }) => {
    try {
      return await authService.checkAuth(signal);
    } catch (error: unknown) {
      return rejectWithValue(
        getApiErrorMessage(error, 'Не удалось проверить авторизацию. Повторите попытку.')
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { isAuthChecking, isLoading } = getState().auth;
      return !isAuthChecking && !isLoading;
    },
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: state => {
      state.error = null;
    },
    invalidateAuthRequest: (state, action: PayloadAction<string>) => {
      // После unmount поздний fulfilled/rejected не должен менять другую форму или сессию.
      if (state.activeRequestId !== action.payload) return;

      state.isLoading = false;
      state.error = null;
      state.activeRequestId = null;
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
      .addCase(login.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
        state.isAuthChecking = false;
        state.authCheckRequestId = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.authChecked = true;
        state.error = null;
        state.authCheckError = null;
        state.favorites = action.payload.favorites;
        state.activeRequestId = null;
      })
      .addCase(login.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.activeRequestId = null;
        if (action.meta.aborted) {
          state.error = null;
          return;
        }

        state.error = action.payload ?? 'Ошибка авторизации';
        state.isAuthenticated = false;
        state.authChecked = true;
        state.user = null;
        state.favorites = [];
      })
      .addCase(register.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
        state.isAuthChecking = false;
        state.authCheckRequestId = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.authChecked = true;
        state.error = null;
        state.authCheckError = null;
        state.favorites = action.payload.favorites;
        state.activeRequestId = null;
      })
      .addCase(register.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.activeRequestId = null;
        if (action.meta.aborted) {
          state.error = null;
          return;
        }

        state.error = action.payload ?? 'Ошибка регистрации';
        state.isAuthenticated = false;
        state.authChecked = true;
        state.user = null;
        state.favorites = [];
      })
      .addCase(logout.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
        state.isAuthChecking = false;
        state.authCheckRequestId = null;
      })
      .addCase(logout.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.authChecked = true;
        state.error = null;
        state.favorites = [];
        state.activeRequestId = null;
      })
      .addCase(logout.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;

        state.isLoading = false;
        state.error = action.payload ?? 'Ошибка выхода';
        state.activeRequestId = null;
      })
      .addCase(checkAuth.pending, (state, action) => {
        state.isAuthChecking = true;
        state.authCheckError = null;
        state.authCheckRequestId = action.meta.requestId;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        if (state.authCheckRequestId !== action.meta.requestId) return;

        state.isAuthChecking = false;
        state.user = action.payload;
        state.isAuthenticated = !!action.payload;
        state.authChecked = true;
        state.authCheckError = null;
        state.favorites = action.payload?.favorites ?? [];
        state.authCheckRequestId = null;
      })
      .addCase(checkAuth.rejected, (state, action) => {
        if (state.authCheckRequestId !== action.meta.requestId) return;

        state.isAuthChecking = false;
        state.authChecked = true;
        state.authCheckError = action.payload ?? 'Не удалось проверить авторизацию';
        state.authCheckRequestId = null;
      });
  },
});

export const {
  clearError,
  invalidateAuthRequest,
  setAuthChecked,
  addToFavorites,
  removeFromFavorites,
  setFavorites,
} = authSlice.actions;
export { authSlice };
export default authSlice.reducer;
