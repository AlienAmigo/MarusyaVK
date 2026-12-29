import React, { useState } from 'react';
import classNames from 'classnames';

import { ImageWithLoader } from '@components/ui/ImageWithLoader';
import { RatingBadge } from '@components/ui/RatingBadge';
import { Button } from '@components/ui/Button';
import { TrailerModal } from '@components/TrailerModal';
import { LikeButton } from '@components/LikeButton';
import RefreshImg from './assets/refresh.svg?react';

import { formatMinutes, isCurrentLanguage } from '@/helpers';

import { useNavigate } from 'react-router-dom';

import { basicRoutesEnum } from '@/routes';

import { VariantEnum, type IMovie } from '@/types';

import st from './MovieDetails.module.scss';

export interface IMovieDetailsProps extends Partial<IMovie> {
  className?: string;
  onRefresh?: () => void;
  fullInfo?: boolean;
}

export const MovieDetails: React.FC<IMovieDetailsProps> = props => {
  const {
    backdropUrl,
    className,
    genres,
    id,
    fullInfo,
    language,
    originalTitle,
    plot,
    posterUrl,
    releaseYear,
    runtime,
    title,
    tmdbRating,
    trailerYouTubeId,
    onRefresh,
  } = props;

  const [showTrailerModal, setShowTrailerModal] = useState<boolean>(false);
  const trailerId = trailerYouTubeId?.trim();
  const hasTrailer = Boolean(trailerId);

  const navigate = useNavigate();

  const classes = classNames(
    st.MovieDetails,
    { [st['MovieDetails--full-info']]: fullInfo },
    className
  );

  const titleText = language && isCurrentLanguage(language) ? originalTitle : title;

  const runtimeText = runtime ? formatMinutes(runtime) : '';

  const genresText = genres?.join(', ');

  const handleOnShowTrailer = () => {
    setShowTrailerModal(true);
  };

  const handleOnShowFilmDetails = () => navigate(`${basicRoutesEnum.FILM}/${id}`);

  const handleOnCloseTrailer = () => setShowTrailerModal(false);

  return (
    <section className={classes}>
      <div className={st.MovieDetails__info}>
        <div className={st.MovieDetails__header}>
          <RatingBadge rating={tmdbRating || 0} />
          <div className={st['MovieDetails__header-wrapper']}>
            <span className={st['MovieDetails__header-item']}>{releaseYear}</span>
            <span className={st['MovieDetails__header-item']}>{genresText}</span>
            <span className={st['MovieDetails__header-item']}>{runtimeText}</span>
          </div>
        </div>
        <h2 className={st.MovieDetails__title}>{titleText}</h2>
        <p className={st.MovieDetails__plot}>{plot}</p>
        <div className={st.MovieDetails__buttons}>
          <Button
            className={st['MovieDetails__trailer-btn']}
            variant={VariantEnum.SECONDARY}
            onClick={handleOnShowTrailer}
            disabled={!hasTrailer}
            title={!hasTrailer ? 'Трейлер недоступен' : undefined}
          >
            {hasTrailer ? 'Трейлер' : 'Трейлер недоступен'}
          </Button>
          {onRefresh && (
            <Button variant={VariantEnum.QUATERNARY} onClick={handleOnShowFilmDetails}>
              О фильме
            </Button>
          )}
          <LikeButton movieId={id} />
          {onRefresh && (
            <Button
              isIcon
              variant={VariantEnum.PRIMARY}
              className={'hidden-sm'}
              onClick={onRefresh}
              aria-label="Показать другой фильм"
            >
              <RefreshImg aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      <div className={st['MovieDetails__poster-wrapper']}>
        <ImageWithLoader
          className={st.MovieDetails__poster}
          alt={title}
          src={backdropUrl || posterUrl}
        />
      </div>
      {showTrailerModal && trailerId && (
        <TrailerModal
          youTubeId={trailerId}
          movieTitle={titleText || title}
          closeModal={handleOnCloseTrailer}
        />
      )}
    </section>
  );
};
