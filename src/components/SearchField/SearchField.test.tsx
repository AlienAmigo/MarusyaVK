// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEARCH_QUERY_DELAY } from '@config';
import { SearchField } from './SearchField';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: requestMock }));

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

const createDeferred = <T,>() => {
  let resolvePromise: (value: T) => void = () => {
    throw new Error('Deferred promise is not initialized');
  };
  const promise = new Promise<T>(resolve => {
    resolvePromise = resolve;
  });

  return { promise, resolve: (value: T) => resolvePromise(value) };
};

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

interface ISearchWithToggleProps {
  onClose: () => void;
  hideOnClose: boolean;
}

const SearchWithToggle = ({ onClose, hideOnClose }: ISearchWithToggleProps) => {
  const [isVisible, setIsVisible] = useState(true);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const handleClose = () => {
    onClose();
    if (hideOnClose) setIsVisible(false);
  };

  return (
    <MemoryRouter>
      <button ref={buttonRef} type="button">
        Toggle
      </button>
      {isVisible && <SearchField toggleSearchField={handleClose} toggleButtonRef={buttonRef} />}
      <LocationDisplay />
    </MemoryRouter>
  );
};

const renderSearchWithToggle = (hideOnClose: boolean) => {
  const onClose = vi.fn();
  render(<SearchWithToggle onClose={onClose} hideOnClose={hideOnClose} />);
  return onClose;
};

const getInput = () => screen.getByRole('combobox', { name: 'Поиск фильмов' });

const changeQuery = (value: string) => {
  fireEvent.change(getInput(), { target: { value } });
};

const advanceTime = async (milliseconds: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
};

const search = async (value: string) => {
  changeQuery(value);
  await advanceTime(SEARCH_QUERY_DELAY);
};

const scrolledElements: Element[] = [];
const scrollIntoViewMock = vi.fn(function (this: Element) {
  scrolledElements.push(this);
});
const initialScrollIntoViewDescriptor = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'scrollIntoView'
);

beforeEach(() => {
  vi.useFakeTimers();
  scrollIntoViewMock.mockClear();
  scrolledElements.length = 0;
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: scrollIntoViewMock,
  });
});

afterEach(() => {
  cleanup();
  requestMock.mockReset();
  vi.clearAllTimers();
  vi.useRealTimers();

  if (initialScrollIntoViewDescriptor) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', initialScrollIntoViewDescriptor);
  } else {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
});

describe('SearchField keyboard and request states', () => {
  it('debounces requests, scrolls active options and selects one with the Enter key', async () => {
    requestMock.mockResolvedValue({ data: [createMovie(1), createMovie(2)] });
    const onClose = renderSearch();

    changeQuery('movie');
    expect(requestMock).not.toHaveBeenCalled();

    await advanceTime(SEARCH_QUERY_DELAY - 1);
    expect(requestMock).not.toHaveBeenCalled();
    await advanceTime(1);

    expect(requestMock).toHaveBeenCalledTimes(1);
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(2);
    expect(options[0].tagName).toBe('A');
    expect(options[0].getAttribute('href')).toBe('/film/1');

    const input = getInput();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe('search-result-1');
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(scrolledElements).toEqual([options[0]]);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe('search-result-2');
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    expect(scrolledElements).toEqual([options[0], options[1]]);

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.getAttribute('aria-activedescendant')).toBe('search-result-1');
    expect(scrolledElements).toEqual([options[0], options[1], options[0]]);
    expect(scrollIntoViewMock).toHaveBeenLastCalledWith({ block: 'nearest' });

    input.focus();
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/film/1');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(input).toHaveProperty('value', '');
  });

  it('starts a new request when the same query is retyped quickly after every clear', async () => {
    requestMock.mockResolvedValue({ data: [createMovie(1)] });
    renderSearch();

    await search('movie');
    expect(screen.getByRole('option')).toBeTruthy();
    expect(requestMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));
    expect(getInput()).toHaveProperty('value', '');
    expect(screen.queryByRole('option')).toBeNull();
    expect(document.activeElement).toBe(getInput());

    changeQuery('movie');
    await advanceTime(SEARCH_QUERY_DELAY - 1);
    expect(requestMock).toHaveBeenCalledTimes(1);
    await advanceTime(1);

    expect(requestMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('option')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));
    changeQuery('movie');
    await advanceTime(SEARCH_QUERY_DELAY);

    expect(requestMock).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('option')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));
    await advanceTime(SEARCH_QUERY_DELAY);
    expect(requestMock).toHaveBeenCalledTimes(3);

    await search('movie');
    expect(requestMock).toHaveBeenCalledTimes(4);
    expect(screen.getByRole('option')).toBeTruthy();

    for (const call of requestMock.mock.calls) {
      expect(call[1]).toMatchObject({ params: { title: 'movie' } });
    }
  });

  it('does not show an active delayed response after clearing the query', async () => {
    const deferred = createDeferred<{ data: ReturnType<typeof createMovie>[] }>();
    requestMock.mockReturnValueOnce(deferred.promise);
    renderSearch();

    await search('movie');
    expect(requestMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));
    await act(async () => {
      deferred.resolve({ data: [createMovie(1)] });
      await deferred.promise;
    });
    await advanceTime(SEARCH_QUERY_DELAY);

    expect(getInput()).toHaveProperty('value', '');
    expect(screen.queryByRole('option')).toBeNull();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(requestMock).toHaveBeenCalledTimes(1);
  });

  it('shows search errors and retries to an explicit empty result', async () => {
    requestMock
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: [] });
    renderSearch();

    await search('unknown');
    expect(screen.getByRole('alert').textContent).toContain('Не удалось выполнить поиск');

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText('Ничего не найдено')).toBeTruthy();
    expect(requestMock).toHaveBeenCalledTimes(2);
  });

  it('keeps keyboard navigation safe when scrollIntoView is unavailable', async () => {
    requestMock.mockResolvedValue({ data: [createMovie(1)] });
    renderSearch();
    await search('movie');
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');

    expect(() => fireEvent.keyDown(getInput(), { key: 'ArrowDown' })).not.toThrow();
    expect(getInput().getAttribute('aria-activedescendant')).toBe('search-result-1');
  });

  it('returns focus to the mobile toggle after Escape', () => {
    const onClose = renderSearchWithToggle(true);
    const input = getInput();
    input.focus();

    fireEvent.keyDown(input, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Toggle' }));
  });

  it('returns focus after an outside close without treating the toggle as outside', () => {
    const onClose = renderSearchWithToggle(true);
    const toggle = screen.getByRole('button', { name: 'Toggle' });

    fireEvent.mouseDown(toggle);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('combobox')).toBeTruthy();

    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it('does not move focus to the toggle on desktop clear or keyboard selection', async () => {
    requestMock.mockResolvedValue({ data: [createMovie(1)] });
    const onClose = renderSearchWithToggle(false);
    const toggle = screen.getByRole('button', { name: 'Toggle' });

    await search('movie');
    fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }));
    expect(document.activeElement).toBe(getInput());
    expect(document.activeElement).not.toBe(toggle);

    await search('movie');
    fireEvent.keyDown(getInput(), { key: 'ArrowDown' });
    getInput().focus();
    fireEvent.keyDown(getInput(), { key: 'Enter' });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('location').textContent).toBe('/film/1');
    expect(document.activeElement).toBe(getInput());
    expect(document.activeElement).not.toBe(toggle);
  });
});
