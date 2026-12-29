import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { useRouteMeta } from '@hooks/useRouteMeta';

/**
 * Синхронизирует метаданные и позицию скролла/фокуса с маршрутом.
 * Размещается вне RouteErrorBoundary: ErrorBoundary намеренно перемонтирует Layout
 * на каждый location.key, и состояние предыдущего маршрута должно переживать этот сброс.
 */
export const RouteLifecycle: React.FC<React.PropsWithChildren> = ({ children }) => {
  const location = useLocation();
  const previousPathnameRef = useRef(location.pathname);

  useRouteMeta();

  useEffect(() => {
    if (previousPathnameRef.current === location.pathname) return;
    previousPathnameRef.current = location.pathname;

    if (!location.hash) {
      window.scrollTo(0, 0);
    }

    // Открытый диалог сам управляет фокусом; фокус у него не перехватываем.
    const activeDialog = document.querySelector('[role="dialog"]');
    if (activeDialog?.contains(document.activeElement)) return;

    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [location.pathname, location.hash]);

  return <>{children}</>;
};
