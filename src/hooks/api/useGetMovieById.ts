import { useEffect } from 'react';
import { useFetch } from '@hooks/useFetch';
import { MOVIE_BY_ID_URL } from '@config';

import type { IMovie } from '@/types';

export const useGetMovieById = (id?: number) => {
  const { state, fetch, refetch, setData } = useFetch<IMovie>(id ? MOVIE_BY_ID_URL(id) : '');

  useEffect(() => {
    if (id) {
      void fetch();
    } else {
      setData(null);
    }
  }, [id, fetch, setData]);

  return { ...state, refetch };
};
