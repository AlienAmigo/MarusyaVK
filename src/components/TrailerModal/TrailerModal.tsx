import React, { useState } from 'react';
import classNames from 'classnames';

import {
  ModalWindow,
  ModalWindowThemeEnum,
  type IModalWindowProps,
} from '@components/ui/ModalWindow';
import { Loader } from '@components/ui/Loader';
import { Button } from '@components/ui/Button';
import { VariantEnum } from '@types';

import st from './TrailerModal.module.scss';

export interface ITrailerModalProps extends IModalWindowProps {
  className?: string;
  youTubeId: string;
  movieTitle?: string;
}

export const TrailerModal: React.FC<ITrailerModalProps> = props => {
  const { youTubeId, movieTitle, className, ...windowProps } = props;

  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  const videoParams = new URLSearchParams({ rel: '0', showinfo: '0', autoplay: '1' });
  const videoLink = `https://www.youtube.com/embed/${encodeURIComponent(youTubeId.trim())}?${videoParams.toString()}`;
  const videoTitle = movieTitle ? `Трейлер фильма «${movieTitle}»` : 'Трейлер фильма';

  const classes = classNames(st.TrailerModal, className);
  const videoClasses = classNames(st.TrailerModal__video, {
    [st['TrailerModal__video--loading']]: status === 'loading',
  });

  const handleRetry = () => {
    setStatus('loading');
    setAttempt(value => value + 1);
  };

  if (!youTubeId.trim()) {
    return (
      <ModalWindow className={classes} {...windowProps} theme={ModalWindowThemeEnum.PREVIEW}>
        <p className={st.TrailerModal__message} role="status">
          Трейлер недоступен
        </p>
      </ModalWindow>
    );
  }

  return (
    <ModalWindow className={classes} {...windowProps} theme={ModalWindowThemeEnum.PREVIEW}>
      {status === 'loading' && <Loader stretch />}
      {status === 'error' ? (
        <div className={st.TrailerModal__error} role="alert">
          <p>Не удалось загрузить трейлер.</p>
          <Button variant={VariantEnum.SECONDARY} onClick={handleRetry}>
            Повторить
          </Button>
        </div>
      ) : (
        <iframe
          key={attempt}
          className={videoClasses}
          title={videoTitle}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          src={videoLink}
          onLoad={() => setStatus('loaded')}
          onErrorCapture={() => setStatus('error')}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
    </ModalWindow>
  );
};
