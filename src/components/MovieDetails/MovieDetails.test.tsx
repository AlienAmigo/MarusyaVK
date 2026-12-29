// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import { MovieDetails } from './MovieDetails';

afterEach(cleanup);

describe('MovieDetails trailer availability', () => {
  it('disables the trailer button and explains the unavailable state', () => {
    const store = configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <MovieDetails id={1} title="Movie" />
        </MemoryRouter>
      </Provider>
    );

    const button = screen.getByRole('button', { name: 'Трейлер недоступен' });
    expect(button).toHaveProperty('disabled', true);
    expect(button.getAttribute('title')).toBe('Трейлер недоступен');
    expect(screen.queryByTitle('Трейлер фильма «Movie»')).toBeNull();
  });

  it('gives the icon-only random movie refresh button an accessible name', () => {
    const store = configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <MovieDetails id={1} title="Movie" onRefresh={() => {}} />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByRole('button', { name: 'Показать другой фильм' })).toBeTruthy();
  });
});
