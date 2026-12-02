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
import Register from './Register';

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

const renderRegister = () => {
  const store = configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    </Provider>
  );
};

const changeField = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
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
});
