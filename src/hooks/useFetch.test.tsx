// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMemo } from 'react';
import type { AxiosRequestConfig } from 'axios';
import { useFetch } from './useFetch';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: requestMock }));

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

interface IHookProps {
  url: string;
  title: string;
}

const useTestFetch = ({ url, title }: IHookProps) => {
  const config = useMemo(() => ({ params: { title } }), [title]);
  return useFetch<string>(url, config);
};

afterEach(() => {
  cleanup();
  requestMock.mockReset();
});

describe('useFetch request lifecycle', () => {
  it('uses the latest URL and params and ignores an older response', async () => {
    const first = createDeferred<{ data: string }>();
    const second = createDeferred<{ data: string }>();
    requestMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook((props: IHookProps) => useTestFetch(props), {
      initialProps: { url: '/first', title: 'first' },
    });

    let firstRequest = Promise.resolve();
    act(() => {
      firstRequest = result.current.fetch();
    });

    rerender({ url: '/second', title: 'second' });

    let secondRequest = Promise.resolve();
    act(() => {
      secondRequest = result.current.refetch();
    });

    expect(requestMock).toHaveBeenNthCalledWith(
      2,
      '/second',
      expect.objectContaining({ params: { title: 'second' } })
    );

    await act(async () => {
      second.resolve({ data: 'second' });
      await secondRequest;
    });

    expect(result.current.state.data).toBe('second');

    await act(async () => {
      first.resolve({ data: 'first' });
      await firstRequest;
    });

    expect(result.current.state.data).toBe('second');
    expect(result.current.state.error).toBeNull();
  });

  it('does not let an older finally stop the latest loading state', async () => {
    const first = createDeferred<{ data: string }>();
    const second = createDeferred<{ data: string }>();
    requestMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook((props: IHookProps) => useTestFetch(props), {
      initialProps: { url: '/first', title: 'first' },
    });

    let firstRequest = Promise.resolve();
    act(() => {
      firstRequest = result.current.fetch();
    });

    rerender({ url: '/second', title: 'second' });

    act(() => {
      void result.current.fetch();
    });

    await act(async () => {
      first.resolve({ data: 'first' });
      await firstRequest;
    });

    expect(result.current.state.isLoading).toBe(true);
    expect(result.current.state.data).toBeNull();

    await act(async () => {
      second.resolve({ data: 'second' });
      await Promise.resolve();
    });

    expect(result.current.state.isLoading).toBe(false);
    expect(result.current.state.data).toBe('second');
  });

  it('deduplicates the same in-flight request', async () => {
    const response = createDeferred<{ data: string }>();
    requestMock.mockReturnValue(response.promise);

    const { result } = renderHook(() => useFetch<string>('/movie'));

    let firstRequest = Promise.resolve();
    let duplicateRequest = Promise.resolve();
    act(() => {
      firstRequest = result.current.fetch();
      duplicateRequest = result.current.fetch();
    });

    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(duplicateRequest).toBe(firstRequest);

    await act(async () => {
      response.resolve({ data: 'movie' });
      await firstRequest;
    });

    expect(result.current.state.data).toBe('movie');
  });

  it('invalidates an active request when data is reset', async () => {
    const response = createDeferred<{ data: string }>();
    let signal: { aborted: boolean } | undefined;

    requestMock.mockImplementation((_url: string, config?: AxiosRequestConfig) => {
      signal = config?.signal ?? undefined;
      return response.promise;
    });

    const { result } = renderHook(() => useFetch<string>('/movie'));

    let request = Promise.resolve();
    act(() => {
      request = result.current.fetch();
    });

    act(() => {
      result.current.setData('reset');
    });

    expect(signal?.aborted).toBe(true);
    expect(result.current.state.data).toBe('reset');

    await act(async () => {
      response.resolve({ data: 'stale' });
      await request;
    });

    expect(result.current.state.data).toBe('reset');
    expect(result.current.state.error).toBeNull();
  });

  it('aborts an active request after unmount', async () => {
    const response = createDeferred<{ data: string }>();
    let signal: { aborted: boolean } | undefined;

    requestMock.mockImplementation((_url: string, config?: AxiosRequestConfig) => {
      signal = config?.signal ?? undefined;
      return response.promise;
    });

    const { result, unmount } = renderHook(() => useFetch<string>('/movie'));

    act(() => {
      void result.current.fetch();
    });

    unmount();

    await waitFor(() => {
      expect(signal?.aborted).toBe(true);
    });
  });
});
