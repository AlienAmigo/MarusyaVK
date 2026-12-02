import { describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse } from 'axios';
import { getApiErrorMessage } from './getApiErrorMessage';

const createResponse = (status: number, data: unknown = {}): AxiosResponse => ({
  data,
  status,
  statusText: '',
  headers: new AxiosHeaders(),
  config: { headers: new AxiosHeaders() },
});

describe('getApiErrorMessage', () => {
  it.each([AxiosError.ECONNABORTED, AxiosError.ETIMEDOUT])(
    'distinguishes timeout error %s',
    code => {
      const error = new AxiosError('Timeout', code);

      expect(getApiErrorMessage(error, 'Fallback')).toBe(
        'Превышено время ожидания ответа сервера. Повторите попытку.'
      );
    }
  );

  it('distinguishes a network failure', () => {
    const error = new AxiosError('Network Error', AxiosError.ERR_NETWORK);

    expect(getApiErrorMessage(error, 'Fallback')).toBe(
      'Ошибка сети. Проверьте подключение и повторите попытку.'
    );
  });

  it('distinguishes a server failure without an API message', () => {
    const error = new AxiosError(
      'Service unavailable',
      AxiosError.ERR_BAD_RESPONSE,
      undefined,
      undefined,
      createResponse(503)
    );

    expect(getApiErrorMessage(error, 'Fallback')).toBe(
      'Сервер временно недоступен. Повторите попытку позже.'
    );
  });

  it('preserves a message returned by the API', () => {
    const error = new AxiosError(
      'Unauthorized',
      AxiosError.ERR_BAD_REQUEST,
      undefined,
      undefined,
      createResponse(401, { message: 'Invalid credentials' })
    );

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Invalid credentials');
  });

  it('uses the scenario fallback for unknown errors', () => {
    expect(getApiErrorMessage(new Error('Unknown'), 'Fallback')).toBe('Fallback');
  });
});
