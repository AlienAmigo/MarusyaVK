import { useEffect, useMemo } from 'react';
import { useFetch } from '@hooks/useFetch';

import { MOVIE_URL } from '@config';

import type { IMovie } from '@/types';

export const useGetMovie = (
  params: {
    count?: number;
    page?: number;
    title?: string;
    genre?: string;
  } = {},
  condition: boolean = true
) => {
  const { count, page, title, genre } = params;
  const requestConfig = useMemo(
    () => ({ params: { count, page, title, genre } }),
    [count, page, title, genre]
  );
  const { state, fetch, refetch, setData } = useFetch<IMovie[]>(MOVIE_URL, requestConfig);

  useEffect(() => {
    if (condition) {
      void fetch();
    } else {
      setData(null);
    }
  }, [condition, requestConfig, fetch, setData]);

  return { ...state, refetch, setData };
};
