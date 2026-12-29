import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@/store';
import { AuthInitializer } from '@/components/AuthInitializer';
import { RouteErrorBoundary } from '@/components/ErrorBoundary';
import { RouteLifecycle } from '@/components/RouteLifecycle';
import './scss/style.scss';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <RouteLifecycle>
          <RouteErrorBoundary>
            <AuthInitializer>
              <App />
            </AuthInitializer>
          </RouteErrorBoundary>
        </RouteLifecycle>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
