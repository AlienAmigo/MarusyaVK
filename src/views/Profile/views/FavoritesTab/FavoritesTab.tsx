import React, { useEffect } from 'react';
import classNames from 'classnames';

import { Loader } from '@components/ui/Loader';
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

  const dispatch = useDispatch<AppDispatch>();
  const { items, isLoading, pendingIds, itemErrors } = useSelector(
    (state: RootState) => state.favorites
  );
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (!isAuthenticated) return;

    const request = dispatch(fetchFavorites());

    return () => {
      request.abort();
    };
  }, [dispatch, isAuthenticated]);

  const handleRemoveFromFavorites = (movieId: number) => {
    void dispatch(removeFromFavorites(movieId));
  };

  return (
    <div className={classes}>
      {isLoading ? (
        <Loader stretch />
      ) : (
        <ul className={st.FavoritesTab__wrapper}>
          {items.map(item => {
            const isPending = pendingIds.includes(item.id);
            const error = itemErrors[item.id];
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
                  aria-describedby={error ? errorId : undefined}
                >
                  {isPending ? <span aria-hidden="true">…</span> : <CrossImg />}
                </button>
                {error && (
                  <p id={errorId} className={st.FavoritesTab__error} role="alert">
                    {error}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default FavoritesTab;
