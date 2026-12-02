import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { AUTH_LOGIN_URL, BASE_URL, PROFILE_URL } from '@config';
import { authService } from './authService';

const server = setupServer();

describe('axiosInstance authentication errors', () => {
  beforeAll(() => {
    server.listen();
  });

  afterEach(() => {
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  it('does not retry a failed login request with 401', async () => {
    let requestCount = 0;

    server.use(
      http.post(`${BASE_URL}${AUTH_LOGIN_URL}`, () => {
        requestCount += 1;
        return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
      })
    );

    await expect(
      authService.login({ email: 'user@example.com', password: 'incorrect-password' })
    ).rejects.toMatchObject({ response: { status: 401 } });
    expect(requestCount).toBe(1);
  });

  it('does not retry an anonymous profile request with 401', async () => {
    let requestCount = 0;

    server.use(
      http.get(`${BASE_URL}${PROFILE_URL}`, () => {
        requestCount += 1;
        return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
      })
    );

    await expect(authService.checkAuth()).resolves.toBeNull();
    expect(requestCount).toBe(1);
  });

  it('propagates profile server errors instead of treating them as anonymous access', async () => {
    server.use(
      http.get(`${BASE_URL}${PROFILE_URL}`, () => {
        return HttpResponse.json({ message: 'Service unavailable' }, { status: 503 });
      })
    );

    await expect(authService.checkAuth()).rejects.toMatchObject({ response: { status: 503 } });
  });

  it('propagates profile network failures', async () => {
    server.use(http.get(`${BASE_URL}${PROFILE_URL}`, () => HttpResponse.error()));

    await expect(authService.checkAuth()).rejects.toThrow();
  });
});
