import React from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@components/ui/Button';
import { routesEnum } from '@/routes';
import { VariantEnum } from '@types';

import st from './ErrorBoundary.module.scss';

export interface IErrorBoundaryProps extends React.PropsWithChildren {
  onReset?: () => void;
}

interface IErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<IErrorBoundaryProps, IErrorBoundaryState> {
  state: IErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): IErrorBoundaryState {
    return { hasError: true };
  }

  private handleReset = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className={st.ErrorBoundary} role="alert">
          <h1 className={st.ErrorBoundary__title}>Не удалось отобразить страницу</h1>
          <p className={st.ErrorBoundary__description}>
            Произошла непредвиденная ошибка. Попробуйте ещё раз или вернитесь на главную.
          </p>
          <div className={st.ErrorBoundary__actions}>
            <Button variant={VariantEnum.SECONDARY} onClick={this.handleReset}>
              Попробовать снова
            </Button>
            <Link
              className={st.ErrorBoundary__homeLink}
              to={routesEnum.HOME}
              onClick={this.handleReset}
            >
              На главную
            </Link>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
