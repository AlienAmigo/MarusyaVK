// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import { authService } from '@services/authService';
import type { User } from '@services/authService';
import Auth from './Auth';

interface IDeferred<T> {
  promise: Promise<T>;
  reject: (reason: Error) => void;
}

const createDeferred = <T,>(): IDeferred<T> => {
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((_resolve, promiseReject) => {
    reject = promiseReject;
  });

  return { promise, reject };
};

const renderAuth = () => {
  const store = configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Auth />
      </MemoryRouter>
    </Provider>
  );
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

    fireEvent.change(screen.getByLabelText('Поле ввода электронной почты'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Поле ввода пароля'), {
      target: { value: 'secret' },
    });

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
});
