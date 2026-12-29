// @vitest-environment jsdom

import { StrictMode } from 'react';
import type { PropsWithChildren } from 'react';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxiosRequestConfig } from 'axios';
import { MOVIE_GENRES_URL } from '@config';
import { clearGenrePostersCache, useGetGenres } from './useGetGenres';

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

const posterResponse = (genre: string) => ({
  data: [{ id: 1, title: `Movie ${genre}`, backdropUrl: `https://img.test/${genre}.jpg` }],
});

const strictModeWrapper = ({ children }: PropsWithChildren) => <StrictMode>{children}</StrictMode>;

afterEach(() => {
  cleanup();
  clearGenrePostersCache();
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

describe('useGetGenres progressive posters', () => {
  it('exposes genres and isLoading=false before posters finish, then appends posters progressively', async () => {
    const deferreds = new Map<string, IDeferred<{ data: { backdropUrl: string }[] }>>();
    const genres = ['drama', 'comedy', 'horror', 'action', 'fantasy', 'romance'];

    getMock.mockImplementation((url: string, config?: AxiosRequestConfig) => {
      if (url === MOVIE_GENRES_URL) return Promise.resolve({ data: genres });
      const genre = config?.params?.genre as string;
      const deferred = createDeferred<{ data: { backdropUrl: string }[] }>();
      deferreds.set(genre, deferred);
      return deferred.promise;
    });

    const { result } = renderHook(() => useGetGenres());

    await waitFor(() => {
      expect(result.current.data).toEqual(genres);
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isLoadingPosters).toBe(true);
    expect(result.current.genrePosters).toEqual([]);

    // Параллелизм ограничен 4 запросами, даже когда жанров больше.
    expect(deferreds.size).toBe(4);

    await act(async () => {
      deferreds.get('comedy')!.resolve(posterResponse('comedy'));
      await Promise.resolve();
    });
    expect(result.current.genrePosters).toEqual([
      { genre: 'comedy', imgUrl: 'https://img.test/comedy.jpg' },
    ]);
    // Освободившийся слот воркера сразу взял следующий жанр.
    expect(deferreds.size).toBe(5);

    await act(async () => {
      while (deferreds.size < genres.length) {
        for (const [genre, deferred] of deferreds) {
          deferred.resolve(posterResponse(genre));
        }
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      for (const [genre, deferred] of deferreds) {
        deferred.resolve(posterResponse(genre));
      }
    });

    await waitFor(() => {
      expect(result.current.isLoadingPosters).toBe(false);
    });
    expect(result.current.genrePosters).toHaveLength(genres.length);
    expect(deferreds.size).toBe(genres.length);
  });

  it('serves cached posters on a subsequent mount without new poster requests', async () => {
    getMock.mockImplementation((url: string, config?: AxiosRequestConfig) => {
      if (url === MOVIE_GENRES_URL) return Promise.resolve({ data: ['drama', 'comedy'] });
      const genre = config?.params?.genre as string;
      return Promise.resolve(posterResponse(genre));
    });

    const first = renderHook(() => useGetGenres());
    await waitFor(() => {
      expect(first.result.current.genrePosters).toHaveLength(2);
      expect(first.result.current.isLoadingPosters).toBe(false);
    });
    first.unmount();

    // 1 запрос списка жанров + 2 запроса постеров.
    expect(getMock).toHaveBeenCalledTimes(3);
    getMock.mockClear();

    const second = renderHook(() => useGetGenres());
    await waitFor(() => {
      expect(second.result.current.genrePosters).toHaveLength(2);
    });
    expect(second.result.current.isLoadingPosters).toBe(false);
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(getMock).toHaveBeenCalledWith(MOVIE_GENRES_URL, expect.anything());
  });

  it('aborts in-flight poster requests on unmount and ignores late responses', async () => {
    const posterDeferred = createDeferred<{ data: { backdropUrl: string }[] }>();
    const posterSignals: { aborted: boolean }[] = [];

    getMock.mockImplementation((url: string, config?: AxiosRequestConfig) => {
      if (url === MOVIE_GENRES_URL) return Promise.resolve({ data: ['drama'] });
      if (config?.signal) posterSignals.push(config.signal);
      return posterDeferred.promise;
    });

    const { result, unmount } = renderHook(() => useGetGenres());
    await waitFor(() => {
      expect(result.current.data).toEqual(['drama']);
      expect(posterSignals).toHaveLength(1);
    });

    unmount();
    await waitFor(() => {
      expect(posterSignals[0].aborted).toBe(true);
    });

    await act(async () => {
      posterDeferred.resolve(posterResponse('drama'));
      await posterDeferred.promise;
    });

    expect(result.current.genrePosters).toEqual([]);
  });
});
