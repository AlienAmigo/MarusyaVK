// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import { authService } from '@services/authService';
import type { User } from '@services/authService';
import Register from '@views/Register';
import Auth from './Auth';

interface IDeferred<T> {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

const createDeferred = <T,>(): IDeferred<T> => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, resolve, reject };
};

const user: User = {
  id: 1,
  email: 'user@example.com',
  name: 'Test',
  surname: 'User',
  favorites: [7, 8],
};

const redirectLocation = {
  pathname: '/genres',
  search: '?sort=rating',
  hash: '#top',
};

const RedirectTarget = () => {
  const location = useLocation();
  return (
    <div data-testid="redirect-target">{`${location.pathname}${location.search}${location.hash}`}</div>
  );
};

const createStore = () =>
  configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });

const renderAuth = () => {
  const store = createStore();
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Auth />
      </MemoryRouter>
    </Provider>
  );
};

const renderAuthRoutes = () => {
  const store = createStore();
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: '/auth', state: { from: redirectLocation } }]}>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/register" element={<Register />} />
          <Route path="/genres" element={<RedirectTarget />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );

  return store;
};

const fillAuthForm = () => {
  fireEvent.change(screen.getByLabelText('Поле ввода электронной почты'), {
    target: { value: 'user@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Поле ввода пароля'), {
    target: { value: 'secret' },
  });
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Auth form', () => {
  it('prevents duplicate submission and exposes the server error to fields', async () => {
    const deferred = createDeferred<User>();
    const loginSpy = vi.spyOn(authService, 'login').mockReturnValue(deferred.promise);
    renderAuth();

    fillAuthForm();

    const form = screen.getByRole('form', { name: 'Форма входа' });
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Кнопка входа' })).toHaveProperty('disabled', true);

    await act(async () => {
      deferred.reject(new Error('Unauthorized'));
      await deferred.promise.catch(() => {});
    });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Ошибка авторизации');
    });

    for (const label of ['Поле ввода электронной почты', 'Поле ввода пароля']) {
      const input = screen.getByLabelText(label);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe('auth-error');
    }

    expect(screen.getByRole('button', { name: 'Кнопка входа' })).toHaveProperty('disabled', false);
  });

  it.each(['rejected', 'fulfilled'] as const)(
    'ignores a %s login result after switching to registration',
    async outcome => {
      const deferred = createDeferred<User>();
      const loginSpy = vi.spyOn(authService, 'login').mockReturnValue(deferred.promise);
      const store = renderAuthRoutes();

      fillAuthForm();
      fireEvent.submit(screen.getByRole('form', { name: 'Форма входа' }));
      fireEvent.click(screen.getByRole('link', { name: 'Ссылка на страницу регистрации' }));

      expect(screen.getByRole('form', { name: 'Форма регистрации' })).toBeTruthy();
      expect(loginSpy.mock.calls[0][1]?.aborted).toBe(true);

      await act(async () => {
        if (outcome === 'fulfilled') {
          deferred.resolve(user);
        } else {
          deferred.reject(new Error('Unauthorized'));
        }
        await deferred.promise.catch(() => {});
      });

      await waitFor(() => {
        expect(
          screen.getByRole('form', { name: 'Форма регистрации' }).getAttribute('aria-busy')
        ).toBe('false');
      });
      expect(screen.queryByRole('alert')).toBeNull();
      expect(store.getState().auth).toMatchObject({
        isAuthenticated: false,
        isLoading: false,
        error: null,
        activeRequestId: null,
        user: null,
      });
    }
  );

  it('redirects to the original location after a successful login', async () => {
    const deferred = createDeferred<User>();
    vi.spyOn(authService, 'login').mockReturnValue(deferred.promise);
    const store = renderAuthRoutes();

    fillAuthForm();
    fireEvent.submit(screen.getByRole('form', { name: 'Форма входа' }));

    await act(async () => {
      deferred.resolve(user);
      await deferred.promise;
    });

    await waitFor(() => {
      expect(screen.getByTestId('redirect-target').textContent).toBe('/genres?sort=rating#top');
    });
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.user).toEqual(user);
  });
});
