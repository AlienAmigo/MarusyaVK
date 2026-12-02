import React, { Suspense } from 'react';
import { QueryState } from '@components/ui/QueryState';

export const SuspenseElement = (element: React.ReactElement) => {
  return (
    <Suspense
      fallback={
        <QueryState isLoading loadingText="Загрузка страницы">
          {null}
        </QueryState>
      }
    >
      {element}
    </Suspense>
  );
};
