// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import type { User } from '@services/authService';
import { Header } from './Header';

afterEach(cleanup);

const renderHeader = (user: User | null = null) => {
  const initialAuth = authReducer(undefined, { type: 'test/init' });
  const store = configureStore({
    reducer: { auth: authReducer, favorites: favoritesReducer },
    preloadedState: {
      auth: {
        ...initialAuth,
        isAuthenticated: Boolean(user),
        user,
      },
    },
  });

  const { container } = render(
    <Provider store={store}>
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    </Provider>
  );

  return container;
};

describe('Header accessible names (text hidden on mobile)', () => {
  it('keeps accessible names on anonymous links when visible labels are display:none', () => {
    const container = renderHeader();

    const genres = screen.getByRole('link', { name: 'Жанры' });
    const login = screen.getByRole('link', { name: 'Войти' });
    expect(genres.getAttribute('href')).toBe('/genres');
    expect(login.getAttribute('href')).toBe('/auth');
    expect(genres.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(login.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('ul')?.querySelector(':scope > :not(li)')).toBeNull();
  });

  it('uses the user name or fallback for the profile link accessible name', () => {
    renderHeader({
      id: 1,
      email: 'user@example.com',
      name: 'Пётр',
      surname: 'Иванов',
      favorites: [],
    });

    const profile = screen.getByRole('link', { name: 'Пётр' });
    expect(profile.getAttribute('href')).toBe('/profile');
    expect(profile.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
