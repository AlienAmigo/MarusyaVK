// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import type { User } from '@services/authService';
import Profile from './Profile';

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: { get: getMock } }));

const user: User = {
  id: 1,
  email: 'user@example.com',
  name: 'Test',
  surname: 'User',
  favorites: [],
};

const activeClass = 'Profile__tab--active';

const renderProfile = (path: string) => {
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

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/profile/*" element={<Profile />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
};

const getFavoritesTab = () => screen.getByRole('button', { name: /Избранные фильмы/ });
const getSettingsTab = () => screen.getByRole('button', { name: /Настройка аккаунта/ });

afterEach(() => {
  cleanup();
  getMock.mockReset();
});

describe('Profile nested routes', () => {
  it('shows 404 without a falsely active tab for an unknown subroute', async () => {
    getMock.mockResolvedValue({ data: [] });
    renderProfile('/profile/unknown');

    expect(await screen.findByText(/404/)).toBeTruthy();
    expect(getFavoritesTab().className).not.toContain(activeClass);
    expect(getSettingsTab().className).not.toContain(activeClass);
    expect(getMock).not.toHaveBeenCalled();
  });

  it('activates the correct tab after navigation', async () => {
    getMock.mockResolvedValue({ data: [] });
    renderProfile('/profile/settings');

    await waitFor(() => {
      expect(getSettingsTab().className).toContain(activeClass);
    });
    expect(getFavoritesTab().className).not.toContain(activeClass);

    fireEvent.click(getFavoritesTab());

    await waitFor(() => {
      expect(getFavoritesTab().className).toContain(activeClass);
    });
    expect(getSettingsTab().className).not.toContain(activeClass);
    await waitFor(() => {
      expect(getMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(getSettingsTab());

    await waitFor(() => {
      expect(getSettingsTab().className).toContain(activeClass);
    });
    expect(getFavoritesTab().className).not.toContain(activeClass);
  });
});
