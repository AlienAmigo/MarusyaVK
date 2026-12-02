// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { SearchField } from './SearchField';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: requestMock }));
vi.mock('@/hooks', async importOriginal => {
  const actual = await importOriginal<typeof import('@/hooks')>();
  return { ...actual, useDebounce: <T,>(value: T) => value };
});

const createMovie = (id: number) => ({
  id,
  title: `Movie ${id}`,
  posterUrl: '',
  backdropUrl: '',
  tmdbRating: 8,
  releaseYear: 2024,
  genres: ['drama'],
  runtime: 90,
});

const LocationDisplay = () => {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
};

const renderSearch = (onClose = vi.fn()) => {
  render(
    <MemoryRouter>
      <SearchField toggleSearchField={onClose} />
      <LocationDisplay />
    </MemoryRouter>
  );

  return onClose;
};

const changeQuery = (value: string) => {
  fireEvent.change(screen.getByRole('combobox', { name: 'Поиск фильмов' }), {
    target: { value },
  });
};

afterEach(() => {
  cleanup();
  requestMock.mockReset();
  vi.clearAllMocks();
});

describe('SearchField keyboard and request states', () => {
  it('selects results with arrows and submits the active result', async () => {
    requestMock.mockResolvedValue({ data: [createMovie(1), createMovie(2)] });
    const onClose = renderSearch();

    changeQuery('movie');
    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(2);

    const input = screen.getByRole('combobox', { name: 'Поиск фильмов' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe('search-result-1');
    expect(options[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe('search-result-2');
    expect(options[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.getAttribute('aria-activedescendant')).toBe('search-result-1');

    fireEvent.submit(screen.getByRole('search'));

    expect(screen.getByTestId('location').textContent).toBe('/film/1');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(input).toHaveProperty('value', '');
  });

  it('shows search errors and retries to an explicit empty result', async () => {
    requestMock
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: [] });
    renderSearch();

    changeQuery('unknown');

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Не удалось выполнить поиск');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(screen.getByText('Ничего не найдено')).toBeTruthy();
    });
    expect(requestMock).toHaveBeenCalledTimes(2);
  });

  it('clears the query and hides results', async () => {
    requestMock.mockResolvedValue({ data: [createMovie(1)] });
    renderSearch();

    changeQuery('movie');
    await screen.findByRole('option');

    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));

    expect(screen.getByRole('combobox', { name: 'Поиск фильмов' })).toHaveProperty('value', '');
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('does not treat the mobile toggle button as an outside click', () => {
    const onClose = vi.fn();
    const ToggleAndSearch = () => {
      const buttonRef = useRef<HTMLButtonElement | null>(null);
      return (
        <>
          <button ref={buttonRef}>Toggle</button>
          <SearchField toggleSearchField={onClose} toggleButtonRef={buttonRef} />
        </>
      );
    };

    render(
      <MemoryRouter>
        <ToggleAndSearch />
      </MemoryRouter>
    );

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Toggle' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
