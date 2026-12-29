import React from 'react';
import classNames from 'classnames';

import { PageTitle } from '@components/ui/PageTitle';
import { QueryState } from '@components/ui/QueryState';
import { GenreCard } from '@components/GenreCard';

import { useGetGenres } from '@hooks/api/useGetGenres';

import st from './Genres.module.scss';

export interface IGenres {
  className?: string;
}

const Genres: React.FC<IGenres> = ({ className }) => {
  const classes = classNames(st.Genres, className);

  const {
    data: genresList,
    genrePosters,
    isLoading,
    isLoadingPosters,
    error,
    refetch,
  } = useGetGenres();

  const posterMap = genrePosters.reduce(
    (acc, item) => {
      acc[item.genre] = item.imgUrl;
      return acc;
    },
    {} as Record<string, string>
  );

  return (
    <section className={classes}>
      <PageTitle>Жанры фильмов</PageTitle>
      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={genresList?.length === 0}
        errorTitle="Не удалось загрузить жанры"
        emptyText="Список жанров пока пуст."
        onRetry={refetch}
      >
        <ul className={st.Genres__list}>
          {genresList?.map(item => (
            <li key={item} className={st['Genres__list-item']}>
              <GenreCard
                genre={item}
                imgUrl={posterMap[item] || ''}
                isPosterLoading={isLoadingPosters && !posterMap[item]}
              />
            </li>
          ))}
        </ul>
      </QueryState>
    </section>
  );
};

export default Genres;
