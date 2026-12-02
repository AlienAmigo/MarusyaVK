// @vitest-environment jsdom

import { StrictMode } from 'react';
import type { PropsWithChildren } from 'react';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxiosRequestConfig } from 'axios';
import { MOVIE_GENRES_URL } from '@config';
import { useGetGenres } from './useGetGenres';

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: { get: getMock } }));

interface IDeferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

const createDeferred = <T,>(): IDeferred<T> => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(promiseResolve => {
    resolve = promiseResolve;
  });

  return { promise, resolve };
};

const strictModeWrapper = ({ children }: PropsWithChildren) => <StrictMode>{children}</StrictMode>;

afterEach(() => {
  cleanup();
  getMock.mockReset();
});

describe('useGetGenres request lifecycle', () => {
  it('deduplicates initialization in StrictMode', async () => {
    getMock.mockResolvedValue({ data: [] });

    const { result } = renderHook(() => useGetGenres(), { wrapper: strictModeWrapper });

    await waitFor(() => {
      expect(result.current.data).toEqual([]);
    });

    expect(result.current.isLoading).toBe(false);
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(getMock).toHaveBeenCalledWith(MOVIE_GENRES_URL, {
      signal: expect.any(AbortSignal),
    });
  });

  it('aborts the whole request sequence after unmount', async () => {
    const response = createDeferred<{ data: string[] }>();
    let signal: { aborted: boolean } | undefined;

    getMock.mockImplementation((_url: string, config?: AxiosRequestConfig) => {
      signal = config?.signal ?? undefined;
      return response.promise;
    });

    const { result, unmount } = renderHook(() => useGetGenres());
    const request = result.current.refetch();

    unmount();

    await waitFor(() => {
      expect(signal?.aborted).toBe(true);
    });

    await act(async () => {
      response.resolve({ data: ['drama'] });
      await request;
    });

    expect(getMock).toHaveBeenCalledTimes(1);
  });
});
