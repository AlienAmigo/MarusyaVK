import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { BASE_URL, PROFILE_URL } from '@config';
import authReducer, { checkAuth, logout, type AuthState } from './authSlice';
import type { User } from '@services/authService';

const server = setupServer();

const user: User = {
  id: 1,
  email: 'user@example.com',
  name: 'Test',
  surname: 'User',
  favorites: [7, 8],
};

describe('auth session initialization', () => {
  beforeAll(() => {
    server.listen();
  });

  afterEach(() => {
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  it('ignores duplicate in-flight auth checks', async () => {
    let requestCount = 0;

    server.use(
      http.get(`${BASE_URL}${PROFILE_URL}`, async () => {
        requestCount += 1;
        await delay(25);
        return HttpResponse.json(null);
      })
    );

    const store = configureStore({ reducer: { auth: authReducer } });
    const firstCheck = store.dispatch(checkAuth());
    const duplicateCheck = store.dispatch(checkAuth());

    await Promise.all([firstCheck, duplicateCheck]);

    expect(requestCount).toBe(1);
    expect(store.getState().auth.authChecked).toBe(true);
  });

  it('keeps the current session and exposes an error after an infrastructure failure', async () => {
    server.use(
      http.get(`${BASE_URL}${PROFILE_URL}`, () => {
        return HttpResponse.json({ message: 'Service unavailable' }, { status: 503 });
      })
    );

    const currentState: AuthState = {
      user,
      isAuthenticated: true,
      isLoading: false,
      authChecked: true,
      error: null,
      authCheckError: null,
      favorites: user.favorites,
    };
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: { auth: currentState },
    });

    await store.dispatch(checkAuth());

    const state = store.getState().auth;
    expect(state.authCheckError).toBe('Service unavailable');
    expect(state.user).toEqual(user);
    expect(state.isAuthenticated).toBe(true);
    expect(state.favorites).toEqual([7, 8]);
  });

  it('keeps the current session after a rejected logout request', () => {
    const currentState: AuthState = {
      user,
      isAuthenticated: true,
      isLoading: false,
      authChecked: true,
      error: null,
      authCheckError: null,
      favorites: user.favorites,
    };

    const state = authReducer(currentState, {
      type: logout.rejected.type,
      payload: 'Network error',
    });

    expect(state.user).toEqual(user);
    expect(state.isAuthenticated).toBe(true);
    expect(state.favorites).toEqual([7, 8]);
    expect(state.error).toBe('Network error');
  });
});
