import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button } from '@components/ui/Button';
import { Loader } from '@components/ui/Loader';
import { useAuth } from '@hooks/api/useAuth';
import { routesEnum } from '@/routes';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isAuthChecking, authChecked, authCheckError, checkAuth } = useAuth();
  const location = useLocation();

  if (!authChecked || isAuthChecking) {
    return <Loader center label="Проверка авторизации" />;
  }

  if (authCheckError) {
    return (
      <section role="alert">
        <h1>Не удалось проверить авторизацию</h1>
        <p>{authCheckError}</p>
        <Button
          onClick={() => {
            void checkAuth();
          }}
        >
          Повторить
        </Button>
      </section>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={routesEnum.AUTH} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
