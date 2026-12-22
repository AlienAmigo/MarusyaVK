import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';

import {
  ModalWindow,
  ModalWindowThemeEnum,
  type IModalWindowProps,
} from '@components/ui/ModalWindow';
import { Loader } from '@components/ui/Loader';
import { Button } from '@components/ui/Button';
import { VariantEnum } from '@types';

import { initializeYouTubePlayer } from './youTubePlayer';
import st from './TrailerModal.module.scss';

export interface ITrailerModalProps extends IModalWindowProps {
  className?: string;
  youTubeId: string;
  movieTitle?: string;
}

type TrailerStatus = 'loading' | 'loaded' | 'error';

interface ITrailerResult {
  attemptKey: string;
  status: TrailerStatus;
}

export const TrailerModal: React.FC<ITrailerModalProps> = props => {
  const { youTubeId, movieTitle, className, ...windowProps } = props;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ITrailerResult | null>(null);

  const trimmedYouTubeId = youTubeId.trim();
  const attemptKey = `${trimmedYouTubeId}:${attempt}`;
  const status = result?.attemptKey === attemptKey ? result.status : 'loading';
  const videoParams = new URLSearchParams({
    rel: '0',
    showinfo: '0',
    autoplay: '1',
    enablejsapi: '1',
  });
  const videoLink = `https://www.youtube.com/embed/${encodeURIComponent(trimmedYouTubeId)}?${videoParams.toString()}`;
  const videoTitle = movieTitle ? `Трейлер фильма «${movieTitle}»` : 'Трейлер фильма';

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!trimmedYouTubeId || !iframe) {
      return;
    }

    // onLoad iframe срабатывает и для страниц ошибок, поэтому готовность определяет IFrame API.
    return initializeYouTubePlayer({
      iframe,
      videoTitle,
      onReady: () => setResult({ attemptKey, status: 'loaded' }),
      onError: () => setResult({ attemptKey, status: 'error' }),
    });
  }, [attemptKey, trimmedYouTubeId, videoTitle]);

  const classes = classNames(st.TrailerModal, className);
  const videoClasses = classNames(st.TrailerModal__video, {
    [st['TrailerModal__video--loading']]: status === 'loading',
  });

  const handleRetry = () => {
    setAttempt(value => value + 1);
  };

  if (!trimmedYouTubeId) {
    return (
      <ModalWindow
        className={classes}
        {...windowProps}
        theme={ModalWindowThemeEnum.PREVIEW}
        ariaLabel={videoTitle}
      >
        <p className={st.TrailerModal__message} role="status">
          Трейлер недоступен
        </p>
      </ModalWindow>
    );
  }

  return (
    <ModalWindow
      className={classes}
      {...windowProps}
      theme={ModalWindowThemeEnum.PREVIEW}
      ariaLabel={videoTitle}
    >
      {status === 'loading' && <Loader stretch label="Загрузка трейлера" />}
      {status === 'error' ? (
        <div className={st.TrailerModal__error} role="alert">
          <p>Не удалось загрузить трейлер.</p>
          <Button variant={VariantEnum.SECONDARY} onClick={handleRetry}>
            Повторить
          </Button>
        </div>
      ) : (
        <iframe
          key={attemptKey}
          ref={iframeRef}
          className={videoClasses}
          title={videoTitle}
          // Скрытый iframe не должен участвовать в фокус-трапе диалога.
          hidden={status !== 'loaded'}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          src={videoLink}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
    </ModalWindow>
  );
};
