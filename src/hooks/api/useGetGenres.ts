import { useCallback, useEffect, useRef, useState } from 'react';
import { MOVIE_GENRES_URL, MOVIE_URL } from '@config';
import axiosInstance from '@services/axiosInstance';
import type { IMovie } from '@types';

export interface IGenrePosters {
  genre: string;
  imgUrl: string;
}

interface IGenresRequest {
  id: number;
  controller: AbortController;
  promise: Promise<void>;
}

// Ограничиваем параллелизм, чтобы десятки постеров не перегружали внешний API и канал браузера.
const POSTER_CONCURRENCY = 4;

// Постеры жанров публичные и редко меняются: кеш в памяти вкладки позволяет возвращаться
// на страницу жанров без повторной серии запросов.
const genrePosterCache = new Map<string, string>();

// Сброс кеша нужен изолированным тестам, чтобы не делить результаты между кейсами.
export const clearGenrePostersCache = () => {
  genrePosterCache.clear();
};

export const useGetGenres = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [genresList, setGenresList] = useState<string[] | null>(null);
  const [genrePosters, setGenrePosters] = useState<IGenrePosters[]>([]);
  const [isLoadingPosters, setIsLoadingPosters] = useState(false);

  const activeRequest = useRef<IGenresRequest | null>(null);
  const requestId = useRef(0);
  const isMounted = useRef(false);

  const fetchAllData = useCallback((): Promise<void> => {
    if (activeRequest.current) {
      return activeRequest.current.promise;
    }

    const controller = new AbortController();
    const currentRequestId = requestId.current + 1;
    requestId.current = currentRequestId;

    const isCurrentRequest = () =>
      isMounted.current && requestId.current === currentRequestId && !controller.signal.aborted;

    setIsLoading(true);
    setIsLoadingPosters(false);
    setError(null);
    setGenresList(null);
    setGenrePosters([]);

    const promise = (async () => {
      try {
        const response = await axiosInstance.get<string[]>(MOVIE_GENRES_URL, {
          signal: controller.signal,
        });

        if (!isCurrentRequest()) return;

        const genres = response.data;
        setGenresList(genres);
        setIsLoading(false);

        if (genres.length === 0) return;

        const cachedPosters: IGenrePosters[] = [];
        const usedPosters = new Set<string>();
        const uncachedGenres: string[] = [];

        for (const genre of genres) {
          const cachedUrl = genrePosterCache.get(genre);
          if (cachedUrl) {
            cachedPosters.push({ genre, imgUrl: cachedUrl });
            usedPosters.add(cachedUrl);
          } else {
            uncachedGenres.push(genre);
          }
        }

        if (cachedPosters.length > 0) {
          setGenrePosters(cachedPosters);
        }

        if (uncachedGenres.length === 0) return;

        setIsLoadingPosters(true);
        let nextIndex = 0;

        const loadNextPoster = async () => {
          while (nextIndex < uncachedGenres.length && isCurrentRequest()) {
            const genre = uncachedGenres[nextIndex];
            nextIndex += 1;

            try {
              const moviesResponse = await axiosInstance.get<IMovie[]>(MOVIE_URL, {
                signal: controller.signal,
                params: {
                  count: 10,
                  genre,
                },
              });

              if (!isCurrentRequest()) return;

              const movies = moviesResponse.data || [];
              // Синхронный участок между проверкой usedPosters и add не прерывается
              // параллельными воркерами, поэтому дубли кадров не появляются.
              const uniqueMovie = movies.find(
                movie => movie.backdropUrl && !usedPosters.has(movie.backdropUrl)
              );
              const backdropUrl = uniqueMovie?.backdropUrl ?? movies[0]?.backdropUrl;

              if (!backdropUrl) continue;

              usedPosters.add(backdropUrl);
              genrePosterCache.set(genre, backdropUrl);
              setGenrePosters(prev =>
                prev.some(item => item.genre === genre)
                  ? prev
                  : [...prev, { genre, imgUrl: backdropUrl }]
              );
            } catch {
              if (!isCurrentRequest() || controller.signal.aborted) return;
              // Постер декоративный: ошибка одного жанра не отменяет остальные результаты.
            }
          }
        };

        await Promise.all(
          Array.from({ length: Math.min(POSTER_CONCURRENCY, uncachedGenres.length) }, () =>
            loadNextPoster()
          )
        );
      } catch (requestError: unknown) {
        if (isCurrentRequest()) {
          setError(
            requestError instanceof Error ? requestError : new Error('Не удалось загрузить жанры')
          );
        }
      } finally {
        if (activeRequest.current?.id === currentRequestId) {
          activeRequest.current = null;

          if (isMounted.current) {
            setIsLoading(false);
            setIsLoadingPosters(false);
          }
        }
      }
    })();

    activeRequest.current = { id: currentRequestId, controller, promise };
    return promise;
  }, []);

  useEffect(() => {
    isMounted.current = true;
    void fetchAllData();

    return () => {
      isMounted.current = false;

      queueMicrotask(() => {
        if (isMounted.current) return;

        requestId.current += 1;
        activeRequest.current?.controller.abort();
        activeRequest.current = null;
      });
    };
  }, [fetchAllData]);

  return {
    data: genresList,
    genrePosters,
    // isLoading относится только к списку жанров: названия показываются сразу,
    // а постеры догружаются прогрессивно и отражаются в isLoadingPosters.
    isLoading,
    isLoadingGenres: isLoading,
    isLoadingPosters,
    error,
    refetch: fetchAllData,
  };
};
