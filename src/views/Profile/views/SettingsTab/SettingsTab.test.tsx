// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer, { type AuthState } from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import { authService } from '@services/authService';
import type { User } from '@services/authService';
import SettingsTab from './SettingsTab';

const user: User = {
  id: 1,
  email: 'user@example.com',
  name: 'Test',
  surname: 'User',
  favorites: [7, 8],
};

const LocationProbe = () => {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SettingsTab logout', () => {
  it('shows a rejected logout error without navigating away or clearing the account', async () => {
    const logoutSpy = vi.spyOn(authService, 'logout').mockRejectedValue(new Error('Network error'));
    const authState: AuthState = {
      user,
      isAuthenticated: true,
      isLoading: false,
      isAuthChecking: false,
      authChecked: true,
      error: null,
      authCheckError: null,
      favorites: user.favorites,
      activeRequestId: null,
      authCheckRequestId: null,
    };
    const store = configureStore({
      reducer: { auth: authReducer, favorites: favoritesReducer },
      preloadedState: { auth: authState },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/profile/settings']}>
          <LocationProbe />
          <Routes>
            <Route path="/profile/settings" element={<SettingsTab />} />
            <Route path="/" element={<div>Главная страница</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Выйти из аккаунта' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Ошибка выхода');
    });
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('location').textContent).toBe('/profile/settings');
    expect(screen.queryByText('Главная страница')).toBeNull();
    expect(screen.getByRole('button', { name: 'Выйти из аккаунта' })).toHaveProperty(
      'disabled',
      false
    );
    expect(store.getState().auth).toMatchObject({
      user,
      isAuthenticated: true,
      favorites: user.favorites,
      error: 'Ошибка выхода',
    });
  });
});
