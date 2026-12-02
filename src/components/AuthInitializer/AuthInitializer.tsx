import React, { useEffect } from 'react';
import { useAuth } from '@hooks/api/useAuth';

interface AuthInitializerProps {
  children: React.ReactNode;
}

export const AuthInitializer: React.FC<AuthInitializerProps> = ({ children }) => {
  const { checkAuth, authChecked } = useAuth();

  useEffect(() => {
    if (!authChecked) {
      void checkAuth();
    }
  }, [checkAuth, authChecked]);

  return <>{children}</>;
};
