import React, { useEffect, useState } from 'react';
import classNames from 'classnames';

import { QueryState } from '@components/ui/QueryState';
import { MovieCard } from '@components/MovieCard';
import CrossImg from './assets/cross.svg?react';

import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/store';

import { fetchFavorites, removeFromFavorites } from '@store/slices/favoritesSlice';

import st from './FavoritesTab.module.scss';

export interface IFavoritesTabProps {
  className?: string;
}

const FavoritesTab: React.FC<IFavoritesTabProps> = ({ className }) => {
  const classes = classNames(st.FavoritesTab, className);
  const [retryCount, setRetryCount] = useState(0);

  const dispatch = useDispatch<AppDispatch>();
  const { items, isLoading, error, pendingIds, itemErrors } = useSelector(
    (state: RootState) => state.favorites
  );
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Повторный запуск эффекта в StrictMode переиспользует активный запрос через condition thunk.
    void dispatch(fetchFavorites());
  }, [dispatch, isAuthenticated, retryCount]);

  const handleRemoveFromFavorites = (movieId: number) => {
    void dispatch(removeFromFavorites(movieId));
  };

  const handleRetry = () => setRetryCount(count => count + 1);

  return (
    <div className={classes}>
      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={items.length === 0}
        errorTitle="Не удалось загрузить избранное"
        emptyText="Вы ещё не добавили фильмы в избранное."
        onRetry={handleRetry}
      >
        <ul className={st.FavoritesTab__wrapper}>
          {items.map(item => {
            const isPending = pendingIds.includes(item.id);
            const itemError = itemErrors[item.id];
            const errorId = `favorite-error-${item.id}`;

            return (
              <li key={item.id} className={st.FavoritesTab__item}>
                <MovieCard {...item} alt={item.title} />
                <button
                  type="button"
                  className={classNames(st['FavoritesTab__remove-btn'], {
                    [st['FavoritesTab__remove-btn--pending']]: isPending,
                  })}
                  onClick={() => handleRemoveFromFavorites(item.id)}
                  disabled={isPending}
                  aria-busy={isPending}
                  aria-label={`Удалить "${item.title}" из избранного`}
                  aria-describedby={itemError ? errorId : undefined}
                >
                  {isPending ? <span aria-hidden="true">…</span> : <CrossImg />}
                </button>
                {itemError && (
                  <p id={errorId} className={st.FavoritesTab__error} role="alert">
                    {itemError}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </QueryState>
    </div>
  );
};

export default FavoritesTab;
