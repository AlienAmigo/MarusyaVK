import React from 'react';
import classNames from 'classnames';

import { Link } from 'react-router-dom';
import { ImageWithLoader } from '@components/ui/ImageWithLoader';
import { RatingBadge, RatingBadgeThemeEnum } from '@components/ui/RatingBadge';

import { formatMinutes } from '@/helpers';
import { basicRoutesEnum } from '@/routes';

import type { IMovie } from '@types';

import st from './SearchResultItem.module.scss';

export interface ISearchResultItemProps extends IMovie {
  className?: string;
  onClick?: () => void;
  isActive?: boolean;
}

export const SearchResultItem: React.FC<ISearchResultItemProps> = props => {
  const {
    id,
    className,
    onClick = () => {},
    isActive = false,
    title,
    tmdbRating,
    releaseYear,
    genres,
    runtime,
    backdropUrl,
    posterUrl,
  } = props;
  const classes = classNames(
    st.SearchResultItem,
    { [st['SearchResultItem--active']]: isActive },
    className
  );

  const runtimeText = runtime ? formatMinutes(runtime) : '';
  const genresText = genres?.join(', ');

  return (
    <Link
      id={`search-result-${id}`}
      to={`${basicRoutesEnum.FILM}/${id}`}
      className={classes}
      onClick={onClick}
      role="option"
      aria-selected={isActive}
    >
      <div className={st.SearchResultItem__img}>
        <ImageWithLoader alt={title} src={posterUrl || backdropUrl} />
      </div>
      <div className={st.SearchResultItem__header}>
        <RatingBadge rating={tmdbRating} theme={RatingBadgeThemeEnum.SEARCH} />
        <span className={st['SearchResultItem__header-item']}>{releaseYear}</span>
        <span
          className={classNames(
            st['SearchResultItem__header-item'],
            st['SearchResultItem__header-item--genres']
          )}
        >
          {genresText}
        </span>
        <span className={st['SearchResultItem__header-item']}>{runtimeText}</span>
      </div>
      <p className={st.SearchResultItem__title}>{title}</p>
    </Link>
  );
};
