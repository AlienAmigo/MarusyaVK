import React, { useState, useEffect } from 'react';
import classNames from 'classnames';

import { Loader } from '@components/ui/Loader';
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
  const { data: newData, isLoading } = useGetMovie({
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

      {isLoading && allMovies.length === 0 ? (
        <Loader stretch />
      ) : allMovies.length > 0 ? (
        <ul className={st.Genre__list}>
          {allMovies.map(item => (
            <li key={item.id}>
              <MovieCard {...item} />
            </li>
          ))}
        </ul>
      ) : (
        <></>
      )}

      {isLoading && allMovies.length > 0 && <Loader className={st['Genre__more-btn']} />}

      {newData?.length && !isLoading ? (
        <Button
          className={st['Genre__more-btn']}
          variant={VariantEnum.SECONDARY}
          onClick={handleOnClickMoreBtn}
        >
          Показать ещё
        </Button>
      ) : (
        <></>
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
