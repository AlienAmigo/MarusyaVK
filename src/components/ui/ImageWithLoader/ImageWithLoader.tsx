import React, { useState } from 'react';
import classNames from 'classnames';

import { Loader } from '@components/ui/Loader';

import st from './ImageWithLoader.module.scss';

export interface IImageWithLoaderProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  errorMsg?: React.ReactNode;
  fallback?: React.ReactNode;
  wrapperClassName?: string;
}

interface IImageResult {
  src: string;
  status: 'loaded' | 'error';
}

export const ImageWithLoader: React.FC<IImageWithLoaderProps> = ({
  className,
  wrapperClassName,
  errorMsg = 'Не удалось загрузить изображение',
  src = '',
  fallback = 'Изображение недоступно',
  onLoad,
  onError,
  ...imgProps
}) => {
  const [result, setResult] = useState<IImageResult | null>(null);
  const isLoading = Boolean(src) && result?.src !== src;
  const hasError = Boolean(src) && result?.src === src && result.status === 'error';

  const wrapperClasses = classNames(
    st.ImageWithLoader,
    { [st['ImageWithLoader--loading']]: isLoading },
    wrapperClassName
  );
  const imageClasses = classNames(st.ImageWithLoader__image, className, {
    [st['ImageWithLoader__image--loading']]: isLoading,
  });

  const handleLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
    setResult({ src, status: 'loaded' });
    onLoad?.(event);
  };

  const handleError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    setResult({ src, status: 'error' });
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
