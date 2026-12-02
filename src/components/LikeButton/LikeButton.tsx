import React, { useId } from 'react';
import classNames from 'classnames';

import { Button } from '@components/ui/Button';
import LikeImg from './assets/like.svg?react';
import LikeActiveImg from './assets/likeActive.svg?react';

import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from '@/store';
import { useLocation, useNavigate } from 'react-router-dom';

import { routesEnum } from '@/routes';
import { VariantEnum } from '@types';

import st from './LikeButton.module.scss';
import { addToFavorites, removeFromFavorites } from '@store/slices/favoritesSlice';

export interface ILikeButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  className?: string;
  movieId?: number;
}

export const LikeButton: React.FC<ILikeButtonProps> = ({
  movieId,
  className,
  onClick,
  disabled,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-busy': ariaBusy,
  ...buttonProps
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const generatedId = useId();

  const { isAuthenticated, favorites } = useSelector((state: RootState) => state.auth);
  const { pendingIds, itemErrors } = useSelector((state: RootState) => state.favorites);

  const isLiked = movieId !== undefined && favorites.includes(movieId);
  const isPending = movieId !== undefined && pendingIds.includes(movieId);
  const itemError = movieId === undefined ? undefined : itemErrors[movieId];
  const errorId = `like-button-${generatedId}-error`;
  const describedBy =
    [ariaDescribedBy, itemError ? errorId : undefined].filter(Boolean).join(' ') || undefined;

  const handleOnClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);

    if (event.defaultPrevented || disabled || isPending) return;

    if (!isAuthenticated) {
      navigate(routesEnum.AUTH, { state: { from: location } });
      return;
    }

    if (movieId === undefined) return;

    if (isLiked) {
      void dispatch(removeFromFavorites(movieId));
    } else {
      void dispatch(addToFavorites(movieId));
    }
  };

  return (
    <span className={st.LikeButton}>
      <Button
        {...buttonProps}
        className={classNames(
          st.LikeButton__button,
          { [st['LikeButton__button--pending']]: isPending },
          className
        )}
        isIcon
        variant={VariantEnum.PRIMARY}
        onClick={handleOnClick}
        disabled={disabled || isPending}
        aria-busy={isPending || ariaBusy === true || ariaBusy === 'true'}
        aria-pressed={isLiked}
        aria-label={ariaLabel ?? (isLiked ? 'Удалить из избранного' : 'Добавить в избранное')}
        aria-describedby={describedBy}
      >
        {isLiked ? <LikeActiveImg aria-hidden="true" /> : <LikeImg aria-hidden="true" />}
      </Button>
      {itemError && (
        <span id={errorId} className={st.LikeButton__error} role="alert">
          {itemError}
        </span>
      )}
    </span>
  );
};
