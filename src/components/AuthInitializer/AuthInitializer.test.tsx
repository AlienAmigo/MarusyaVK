// @vitest-environment jsdom

import { StrictMode } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { BASE_URL, PROFILE_URL } from '@config';
import authReducer from '@store/slices/authSlice';
import { AuthInitializer } from './AuthInitializer';

const server = setupServer();

describe('AuthInitializer', () => {
  beforeAll(() => {
    server.listen();
  });

  afterEach(() => {
    cleanup();
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  it('renders public content and checks the session once in StrictMode', async () => {
    let requestCount = 0;

    server.use(
      http.get(`${BASE_URL}${PROFILE_URL}`, async () => {
        requestCount += 1;
        await delay(25);
        return HttpResponse.json(null);
      })
    );

    const store = configureStore({ reducer: { auth: authReducer } });

    render(
      <StrictMode>
        <Provider store={store}>
          <AuthInitializer>
            <main>Публичный контент</main>
          </AuthInitializer>
        </Provider>
      </StrictMode>
    );

    expect(screen.getByText('Публичный контент')).toBeTruthy();
    expect(store.getState().auth.isLoading).toBe(false);
    expect(store.getState().auth.isAuthChecking).toBe(true);

    await waitFor(() => {
      expect(store.getState().auth.authChecked).toBe(true);
    });

    expect(requestCount).toBe(1);
    expect(screen.getByText('Публичный контент')).toBeTruthy();
  });
});
