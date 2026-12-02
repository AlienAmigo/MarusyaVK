import React from 'react';
import classNames from 'classnames';

import { Button } from '@components/ui/Button';
import { Loader } from '@components/ui/Loader';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import { VariantEnum } from '@types';

import st from './QueryState.module.scss';

export interface IQueryStateProps extends React.PropsWithChildren {
  isLoading: boolean;
  error?: unknown;
  isEmpty?: boolean;
  onRetry?: () => void;
  loadingText?: string;
  errorTitle?: string;
  errorFallback?: string;
  emptyText?: React.ReactNode;
  retryLabel?: string;
  className?: string;
}

export const QueryState: React.FC<IQueryStateProps> = ({
  isLoading,
  error,
  isEmpty = false,
  onRetry,
  loadingText = 'Загрузка данных',
  errorTitle = 'Не удалось загрузить данные',
  errorFallback = 'Произошла ошибка при загрузке данных. Повторите попытку.',
  emptyText = 'Нет данных для отображения',
  retryLabel = 'Повторить',
  className,
  children,
}) => {
  const classes = classNames(st.QueryState, className);

  if (isLoading) {
    return (
      <div className={classes} role="status" aria-live="polite">
        <Loader stretch />
        <span className="visually-hidden">{loadingText}</span>
      </div>
    );
  }

  if (error) {
    const errorMessage =
      typeof error === 'string' ? error : getApiErrorMessage(error, errorFallback);

    return (
      <section className={classes} role="alert">
        <div className={st.QueryState__content}>
          <h2 className={st.QueryState__title}>{errorTitle}</h2>
          <p
            className={classNames(st.QueryState__description, st['QueryState__description--error'])}
          >
            {errorMessage}
          </p>
          {onRetry && (
            <Button variant={VariantEnum.SECONDARY} onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
        </div>
      </section>
    );
  }

  if (isEmpty) {
    return (
      <div className={classes} role="status">
        <div className={st.QueryState__content}>
          <p className={st.QueryState__description}>{emptyText}</p>
          {onRetry && (
            <Button variant={VariantEnum.SECONDARY} onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
