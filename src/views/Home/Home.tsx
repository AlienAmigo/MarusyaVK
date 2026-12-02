import React from 'react';
import classNames from 'classnames';

// components
import { MovieDetails } from '@components/MovieDetails';
import { QueryState } from '@components/ui/QueryState';
import { Top10Movies } from '@components/Top10Movies';

//  hooks
import { useGetRandomMovie } from '@hooks/api/useGetRandomMovie';

//  style
import st from './Home.module.scss';

export interface IHome {
  className?: string;
}

const Home: React.FC<IHome> = ({ className }) => {
  const { data, isLoading: isMovieLoading, error, refetch } = useGetRandomMovie();

  const classes = classNames(st.Home, className);

  return (
    <div className={classes}>
      <h1 className="visually-hidden">Главная</h1>
      <div className={st['Home__random-movie']}>
        <QueryState
          isLoading={isMovieLoading}
          error={error}
          isEmpty={!data}
          errorTitle="Не удалось загрузить случайный фильм"
          emptyText="Случайный фильм не найден. Попробуйте обновить страницу."
          onRetry={refetch}
        >
          {data && <MovieDetails {...data} onRefresh={refetch} />}
        </QueryState>
      </div>
      <Top10Movies />
    </div>
  );
};

export default Home;
