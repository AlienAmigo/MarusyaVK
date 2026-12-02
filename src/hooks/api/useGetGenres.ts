import { useCallback, useEffect, useState } from 'react';
import { MOVIE_GENRES_URL, MOVIE_URL } from '@config';
import axiosInstance from '@services/axiosInstance';
import type { IMovie } from '@types';

export interface IGenrePosters {
  genre: string;
  imgUrl: string;
}

export const useGetGenres = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [genresList, setGenresList] = useState<string[] | null>(null);
  const [genrePosters, setGenrePosters] = useState<IGenrePosters[]>([]);
  const [isLoadingPosters, setIsLoadingPosters] = useState(false);

  const fetchGenres = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await axiosInstance.get<string[]>(MOVIE_GENRES_URL);
      setGenresList(response.data);
      return response.data;
    } catch (err) {
      setError(err as Error);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchGenrePosters = useCallback(async (genres: string[]) => {
    if (genres.length === 0) return;

    setIsLoadingPosters(true);

    try {
      const usedPosters = new Set<string>();
      const posters: IGenrePosters[] = [];

      for (const genre of genres) {
        try {
          const response = await axiosInstance.get<IMovie[]>(MOVIE_URL, {
            params: {
              count: 10,
              genre,
            },
          });

          const movies = response.data || [];
          const uniqueMovie = movies.find(
            movie => movie.backdropUrl && !usedPosters.has(movie.backdropUrl)
          );

          if (uniqueMovie?.backdropUrl) {
            usedPosters.add(uniqueMovie.backdropUrl);
            posters.push({
              genre,
              imgUrl: uniqueMovie.backdropUrl,
            });
          } else if (movies.length > 0 && movies[0]?.backdropUrl) {
            posters.push({
              genre,
              imgUrl: movies[0].backdropUrl,
            });
          }
        } catch (error) {
          console.error(`Error fetching posters for ${genre}:`, error);
        }
      }

      setGenrePosters(posters);
    } catch (error) {
      console.error('Error fetching genre posters:', error);
    } finally {
      setIsLoadingPosters(false);
    }
  }, []);

  const fetchAllData = useCallback(async () => {
    const genres = await fetchGenres();
    if (genres) {
      await fetchGenrePosters(genres);
    }
  }, [fetchGenres, fetchGenrePosters]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  return {
    data: genresList,
    genrePosters,
    isLoading: isLoading || isLoadingPosters,
    isLoadingGenres: isLoading,
    isLoadingPosters,
    error,
    refetch: fetchAllData,
    fetchGenres,
    fetchGenrePosters,
  };
};
