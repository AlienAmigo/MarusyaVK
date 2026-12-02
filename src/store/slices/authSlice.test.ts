import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { BASE_URL, PROFILE_URL } from '@config';
import authReducer, {
  checkAuth,
  invalidateAuthRequest,
  login,
  logout,
  register,
  type AuthState,
} from './authSlice';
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

    expect(store.getState().auth.isAuthChecking).toBe(true);
    expect(store.getState().auth.isLoading).toBe(false);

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
      isAuthChecking: false,
      authChecked: true,
      error: null,
      authCheckError: null,
      favorites: user.favorites,
      activeRequestId: null,
      authCheckRequestId: null,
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

  it('ignores a stale auth check after logout', () => {
    let state = authReducer(undefined, checkAuth.pending('check-request', undefined));
    state = authReducer(state, logout.pending('logout-request', undefined));
    state = authReducer(state, logout.fulfilled(undefined, 'logout-request', undefined));
    state = authReducer(state, checkAuth.fulfilled(user, 'check-request', undefined));

    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.favorites).toEqual([]);
    expect(state.isAuthChecking).toBe(false);
    expect(state.authCheckRequestId).toBeNull();
  });

  it('keeps the current session after a rejected logout request', () => {
    const currentState: AuthState = {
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

    const pendingState = authReducer(currentState, logout.pending('logout-request', undefined));
    const state = authReducer(
      pendingState,
      logout.rejected(null, 'logout-request', undefined, 'Network error')
    );

    expect(state.user).toEqual(user);
    expect(state.isAuthenticated).toBe(true);
    expect(state.favorites).toEqual([7, 8]);
    expect(state.error).toBe('Network error');
  });

  it('invalidates cancelled login and registration requests without accepting late results', () => {
    const loginData = { email: 'user@example.com', password: 'secret' };
    const registerData = {
      ...loginData,
      name: 'Test',
      surname: 'User',
      passwordCheck: 'secret',
    };
    const abortError = { name: 'AbortError', message: 'Aborted' };

    let state = authReducer(undefined, login.pending('login-request', loginData));
    state = authReducer(state, invalidateAuthRequest('login-request'));
    state = authReducer(
      state,
      login.rejected(null, 'login-request', loginData, 'Late authorization error')
    );

    expect(state).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
      error: null,
      activeRequestId: null,
      user: null,
    });

    state = authReducer(state, register.pending('register-request', registerData));
    state = authReducer(state, register.rejected(abortError, 'register-request', registerData));

    expect(state).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
      error: null,
      activeRequestId: null,
      user: null,
    });

    state = authReducer(state, login.fulfilled(user, 'login-request', loginData));
    state = authReducer(state, register.fulfilled(user, 'register-request', registerData));

    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.favorites).toEqual([]);
    expect(state.error).toBeNull();
  });
});
