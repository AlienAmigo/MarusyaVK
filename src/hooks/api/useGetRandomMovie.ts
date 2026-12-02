import { useEffect } from 'react';
import { useFetch } from '@hooks/useFetch';
import { MOVIE_RANDOM_URL } from '@config';
import type { IMovie } from '@types';

export const useGetRandomMovie = () => {
  const { state, fetch, refetch } = useFetch<IMovie>(MOVIE_RANDOM_URL);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { ...state, fetch, refetch };
};
