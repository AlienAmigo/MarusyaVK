// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import { authService } from '@services/authService';
import type { User } from '@services/authService';
import { ProtectedRoute } from './ProtectedRoute';

const user: User = {
  id: 1,
  email: 'user@example.com',
  name: 'Test',
  surname: 'User',
  favorites: [],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ProtectedRoute auth retry', () => {
  it('waits for a retry to finish instead of redirecting to login', async () => {
    let resolveCheck!: (value: User | null) => void;
    const checkAuthPromise = new Promise<User | null>(resolve => {
      resolveCheck = resolve;
    });
    vi.spyOn(authService, 'checkAuth').mockReturnValue(checkAuthPromise);

    const initialAuthState = authReducer(undefined, { type: 'test/init' });
    const store = configureStore({
      reducer: { auth: authReducer, favorites: favoritesReducer },
      preloadedState: {
        auth: {
          ...initialAuthState,
          authChecked: true,
          authCheckError: 'Network error',
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/profile']}>
          <Routes>
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <div>Приватный контент</div>
                </ProtectedRoute>
              }
            />
            <Route path="/auth" element={<div>Страница входа</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    expect(screen.queryByText('Страница входа')).toBeNull();
    expect(screen.queryByText('Приватный контент')).toBeNull();
    expect(store.getState().auth.isAuthChecking).toBe(true);

    await act(async () => {
      resolveCheck(user);
      await checkAuthPromise;
    });

    await waitFor(() => {
      expect(screen.getByText('Приватный контент')).toBeTruthy();
    });

    expect(screen.queryByText('Страница входа')).toBeNull();
  });
});
