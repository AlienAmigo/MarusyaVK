import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';

import { ErrorBoundary } from './ErrorBoundary';

export const RouteErrorBoundary: React.FC<React.PropsWithChildren> = ({ children }) => {
  const location = useLocation();
  const [retryCount, setRetryCount] = useState(0);

  // Смена ключа монтирует маршрут заново: эффекты и запросы данных выполняются повторно.
  return (
    <ErrorBoundary
      key={`${location.key}:${retryCount}`}
      onReset={() => setRetryCount(count => count + 1)}
    >
      {children}
    </ErrorBoundary>
  );
};
