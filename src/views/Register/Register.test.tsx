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
import Auth from '@views/Auth';
import Register from './Register';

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

const renderRegister = () => {
  const store = createStore();
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    </Provider>
  );
};

const renderRegisterRoutes = () => {
  const store = createStore();
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: '/register', state: { from: redirectLocation } }]}>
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

const changeField = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

const fillValidRegisterForm = () => {
  changeField('Поле ввода электронной почты', 'user@example.com');
  changeField('Поле ввода имени', 'Test');
  changeField('Поле ввода фамилии', 'User');
  changeField('Поле ввода пароля', 'secret');
  changeField('Поле подтверждения пароля', 'secret');
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Register form', () => {
  it('validates passwords and prevents duplicate submission', async () => {
    const deferred = createDeferred<User>();
    const registerSpy = vi.spyOn(authService, 'register').mockReturnValue(deferred.promise);
    renderRegister();

    changeField('Поле ввода электронной почты', 'user@example.com');
    changeField('Поле ввода имени', 'Test');
    changeField('Поле ввода фамилии', 'User');
    changeField('Поле ввода пароля', 'secret');
    changeField('Поле подтверждения пароля', 'different');

    const form = screen.getByRole('form', { name: 'Форма регистрации' });
    fireEvent.submit(form);

    expect(screen.getByRole('alert').textContent).toBe('Пароли не совпадают');
    expect(registerSpy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Поле ввода пароля').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Поле подтверждения пароля').getAttribute('aria-invalid')).toBe(
      'true'
    );
    expect(screen.getByLabelText('Поле ввода электронной почты').getAttribute('aria-invalid')).toBe(
      'false'
    );

    changeField('Поле подтверждения пароля', 'secret');
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(registerSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Кнопка создания аккаунта' })).toHaveProperty(
      'disabled',
      true
    );

    await act(async () => {
      deferred.reject(new Error('Server error'));
      await deferred.promise.catch(() => {});
    });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Ошибка регистрации');
    });
    expect(screen.getByLabelText('Поле ввода пароля').getAttribute('aria-describedby')).toBe(
      'register-error'
    );
  });

  it.each(['rejected', 'fulfilled'] as const)(
    'ignores a %s registration result after switching to login',
    async outcome => {
      const deferred = createDeferred<User>();
      const registerSpy = vi.spyOn(authService, 'register').mockReturnValue(deferred.promise);
      const store = renderRegisterRoutes();

      fillValidRegisterForm();
      fireEvent.submit(screen.getByRole('form', { name: 'Форма регистрации' }));
      fireEvent.click(screen.getByRole('link', { name: 'Ссылка на страницу авторизации' }));

      expect(screen.getByRole('form', { name: 'Форма входа' })).toBeTruthy();
      expect(registerSpy.mock.calls[0][1]?.aborted).toBe(true);

      await act(async () => {
        if (outcome === 'fulfilled') {
          deferred.resolve(user);
        } else {
          deferred.reject(new Error('Server error'));
        }
        await deferred.promise.catch(() => {});
      });

      await waitFor(() => {
        expect(screen.getByRole('form', { name: 'Форма входа' }).getAttribute('aria-busy')).toBe(
          'false'
        );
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

  it('redirects to the original location after a successful registration', async () => {
    const deferred = createDeferred<User>();
    vi.spyOn(authService, 'register').mockReturnValue(deferred.promise);
    const store = renderRegisterRoutes();

    fillValidRegisterForm();
    fireEvent.submit(screen.getByRole('form', { name: 'Форма регистрации' }));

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
