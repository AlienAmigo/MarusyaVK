// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteLifecycle } from './RouteLifecycle';

const PageProbe = ({ label }: { label: string }) => {
  const navigate = useNavigate();

  return (
    <main id="main-content" tabIndex={-1}>
      <h1>{label}</h1>
      <button type="button" onClick={() => navigate('/genres')}>
        На жанры
      </button>
      <button type="button" onClick={() => navigate('/?tab=1')}>
        Только query
      </button>
    </main>
  );
};

// RouteErrorBoundary в приложении перемонтирует поддерево маршрута по location.key.
const KeyedRoutes = () => {
  const location = useLocation();
  return (
    <div key={location.key}>
      <Routes>
        <Route path="/" element={<PageProbe label="Главная страница" />} />
        <Route path="/genres" element={<PageProbe label="Жанры страница" />} />
      </Routes>
    </div>
  );
};

const renderLifecycle = (initialPath = '/') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <RouteLifecycle>
        <KeyedRoutes />
      </RouteLifecycle>
    </MemoryRouter>
  );

let scrollToMock: ReturnType<typeof vi.fn>;
let dialogNode: HTMLDivElement | null = null;

beforeEach(() => {
  scrollToMock = vi.fn();
  Object.defineProperty(window, 'scrollTo', {
    value: scrollToMock,
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  dialogNode?.remove();
  dialogNode = null;
  cleanup();
});

describe('RouteLifecycle meta, scroll and focus restoration', () => {
  it('updates title, description, Open Graph and canonical and restores scroll/focus on pathname change', async () => {
    renderLifecycle('/');

    expect(document.title).toBe('MarusyaVK — фильмы онлайн');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
      'MarusyaVK'
    );
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      document.title
    );
    const initialCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    expect(initialCanonical.href).toBe(`${window.location.origin}/`);
    expect(scrollToMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'На жанры' }));

    await waitFor(() => {
      expect(document.title).toBe('Жанры фильмов — MarusyaVK');
      expect(document.activeElement).toBe(document.getElementById('main-content'));
    });
    expect(scrollToMock).toHaveBeenCalledWith(0, 0);
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      'Жанры фильмов — MarusyaVK'
    );
    const canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    expect(canonical.href).toBe(`${window.location.origin}/genres`);
  });

  it('does not reset scroll on query-only navigation and does not steal focus from a dialog', async () => {
    renderLifecycle('/');

    fireEvent.click(screen.getByRole('button', { name: 'Только query' }));
    expect(scrollToMock).not.toHaveBeenCalled();

    dialogNode = document.createElement('div');
    dialogNode.setAttribute('role', 'dialog');
    const dialogButton = document.createElement('button');
    dialogNode.appendChild(dialogButton);
    document.body.appendChild(dialogNode);
    dialogButton.focus();

    fireEvent.click(screen.getByRole('button', { name: 'На жанры' }));

    await waitFor(() => {
      expect(document.title).toBe('Жанры фильмов — MarusyaVK');
    });
    expect(scrollToMock).toHaveBeenCalledWith(0, 0);
    expect(document.activeElement).toBe(dialogButton);
  });
});
