import React, { useState, useEffect } from 'react';
import classNames from 'classnames';

import { QueryState } from '@components/ui/QueryState';
import { MovieCard } from '@components/MovieCard';
import { PageTitle } from '@components/ui/PageTitle';
import { Button } from '@components/ui/Button';

import { useParams } from 'react-router-dom';
import { useGetMovie } from '@hooks/api/useGetMovie';

import { uppercaseFirstChar } from '@helpers';

import { VariantEnum, type IMovie } from '@/types';

import st from './Genre.module.scss';

export interface IGenre {
  className?: string;
}

interface IGenreContentProps extends IGenre {
  genre?: string;
}

const GenreContent: React.FC<IGenreContentProps> = ({ className, genre }) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [allMovies, setAllMovies] = useState<IMovie[]>([]);
  const {
    data: newData,
    isLoading,
    error,
    refetch,
  } = useGetMovie({
    page: currentPage,
    genre,
  });

  const classes = classNames(st.Genre, className);

  useEffect(() => {
    if (newData && newData.length > 0) {
      setAllMovies(prev => {
        const movieIds = new Set(prev.map(movie => movie.id));
        const uniqueNewMovies = newData.filter(movie => {
          if (movieIds.has(movie.id)) return false;

          movieIds.add(movie.id);
          return true;
        });

        return uniqueNewMovies.length > 0 ? [...prev, ...uniqueNewMovies] : prev;
      });
    }
  }, [newData]);

  const handleOnClickMoreBtn = () => setCurrentPage(prev => prev + 1);

  const titleText = uppercaseFirstChar(genre);

  return (
    <section className={classes}>
      <PageTitle enableBackButton>{titleText}</PageTitle>

      <QueryState
        isLoading={isLoading && allMovies.length === 0}
        error={allMovies.length === 0 ? error : null}
        isEmpty={allMovies.length === 0}
        errorTitle="Не удалось загрузить фильмы жанра"
        emptyText="В этом жанре пока нет фильмов."
        onRetry={refetch}
      >
        <ul className={st.Genre__list}>
          {allMovies.map(item => (
            <li key={item.id} className={st.Genre__item}>
              <MovieCard
                {...item}
                alt={item.title}
                fallback={item.title}
                loading="lazy"
                decoding="async"
              />
            </li>
          ))}
        </ul>
      </QueryState>

      {allMovies.length > 0 && (
        <QueryState
          isLoading={isLoading}
          error={error}
          errorTitle="Не удалось загрузить следующую страницу"
          onRetry={refetch}
        >
          {newData && newData.length > 0 && !isLoading ? (
            <Button
              className={st['Genre__more-btn']}
              variant={VariantEnum.SECONDARY}
              onClick={handleOnClickMoreBtn}
            >
              Показать ещё
            </Button>
          ) : null}
        </QueryState>
      )}
    </section>
  );
};

const Genre: React.FC<IGenre> = ({ className }) => {
  const { genre } = useParams();

  // Ключ изолирует коллекцию и пагинацию разных жанров без промежуточного запроса старой страницы.
  return <GenreContent key={genre} className={className} genre={genre} />;
};

export default Genre;
