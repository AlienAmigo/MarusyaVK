import React, { useState } from 'react';
import classNames from 'classnames';

import { Loader } from '@components/ui/Loader';

import st from './ImageWithLoader.module.scss';

export interface IImageWithLoaderProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  errorMsg?: React.ReactNode;
  fallback?: React.ReactNode;
  wrapperClassName?: string;
}

export const ImageWithLoader: React.FC<IImageWithLoaderProps> = props => {
  const src = props.src ?? '';

  // Ключ создаёт независимую попытку загрузки даже при возврате к прежнему src.
  return <ImageAttempt key={src} {...props} src={src} />;
};

const ImageAttempt: React.FC<IImageWithLoaderProps> = ({
  className,
  wrapperClassName,
  errorMsg = 'Не удалось загрузить изображение',
  src = '',
  fallback = 'Изображение недоступно',
  onLoad,
  onError,
  ...imgProps
}) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const isLoading = Boolean(src) && status === 'loading';
  const hasError = Boolean(src) && status === 'error';

  const wrapperClasses = classNames(
    st.ImageWithLoader,
    { [st['ImageWithLoader--loading']]: isLoading },
    wrapperClassName
  );
  const imageClasses = classNames(st.ImageWithLoader__image, className, {
    [st['ImageWithLoader__image--loading']]: isLoading,
  });

  const handleLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
    setStatus('loaded');
    onLoad?.(event);
  };

  const handleError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    setStatus('error');
    onError?.(event);
  };

  return (
    <div className={wrapperClasses}>
      {isLoading && <Loader stretch />}
      {!src ? (
        <span className={st.ImageWithLoader__error}>{fallback}</span>
      ) : hasError ? (
        <span className={st.ImageWithLoader__error}>{errorMsg}</span>
      ) : (
        <img
          {...imgProps}
          className={imageClasses}
          src={src}
          onLoad={handleLoad}
          onError={handleError}
        />
      )}
    </div>
  );
};
