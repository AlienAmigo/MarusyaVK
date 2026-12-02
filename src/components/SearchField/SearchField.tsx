import React, { useEffect, useState, useMemo, useRef } from 'react';
import classNames from 'classnames';

import { Loader } from '@components/ui/Loader';
import { Button } from '@components/ui/Button';
import { SearchResultItem } from './components/SearchResultItem';
import MagnifierImg from './assets/magnifier.svg?react';
import CrossImg from './assets/cross.svg?react';

import { useGetMovie } from '@hooks/api/useGetMovie';
import { useDebounce, useOnClickOutside } from '@/hooks';
import { useNavigate } from 'react-router-dom';

import { SEARCH_QUERY_DELAY } from '@config';
import { getApiErrorMessage } from '@helpers/getApiErrorMessage';
import { basicRoutesEnum } from '@/routes';
import { VariantEnum } from '@types';

import st from './SearchField.module.scss';

export interface ISearchFieldProps extends React.HTMLAttributes<HTMLFormElement> {
  className?: string;
  toggleSearchField?: () => void;
  toggleButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

export const SearchField: React.FC<ISearchFieldProps> = ({
  toggleSearchField = () => {},
  toggleButtonRef,
  className,
  ...formProps
}) => {
  const [query, setQuery] = useState<string>('');
  const [activeId, setActiveId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLFormElement | null>(null);
  const resultsListRef = useRef<HTMLUListElement | null>(null);

  const classes = classNames(st.SearchField, className);
  const navigate = useNavigate();
  const searchQuery = useDebounce(query, SEARCH_QUERY_DELAY, { resetValue: '' });
  const normalizedQuery = searchQuery.trim();
  const isDebouncing = query !== searchQuery;

  const movieParams = useMemo(() => {
    return normalizedQuery ? { title: normalizedQuery } : {};
  }, [normalizedQuery]);

  const { data, isLoading, error, refetch, setData } = useGetMovie(
    movieParams,
    Boolean(normalizedQuery)
  );

  const activeIndex = data?.findIndex(item => item.id === activeId) ?? -1;
  const activeResult = activeIndex >= 0 ? data?.[activeIndex] : undefined;
  const showResults =
    Boolean(normalizedQuery) && !isDebouncing && !isLoading && (Boolean(error) || data !== null);

  useEffect(() => {
    if (activeId === null) return;

    const activeOption = resultsListRef.current?.querySelector<HTMLElement>(
      `#search-result-${activeId}`
    );
    activeOption?.scrollIntoView?.({ block: 'nearest' });
  }, [activeId]);

  const clearQuery = () => {
    setQuery('');
    setActiveId(null);
    setData(null);
  };

  const closeSearch = () => {
    clearQuery();
    toggleSearchField();
  };

  const closeSearchAndFocusToggle = () => {
    closeSearch();
    toggleButtonRef?.current?.focus();
  };

  const handleOnClearQuery = () => {
    clearQuery();
    inputRef.current?.focus();
  };

  const handleSelectResult = (id: number) => {
    closeSearch();
    navigate(`${basicRoutesEnum.FILM}/${id}`);
  };

  const selectResult = () => {
    if (isDebouncing || isLoading) return;

    const result = activeResult ?? data?.[0];
    if (result) {
      handleSelectResult(result.id);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    selectResult();
  };

  const handleOnInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setActiveId(null);
    setData(null);
    setQuery(event.target.value);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearchAndFocusToggle();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      selectResult();
      return;
    }

    if (!data?.length) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();

      const currentIndex = data.findIndex(item => item.id === activeId);
      const nextIndex =
        event.key === 'ArrowDown'
          ? (currentIndex + 1 + data.length) % data.length
          : currentIndex <= 0
            ? data.length - 1
            : currentIndex - 1;

      setActiveId(data[nextIndex].id);
    }
  };

  useOnClickOutside(
    toggleButtonRef ? [resultsRef, toggleButtonRef] : resultsRef,
    closeSearchAndFocusToggle
  );

  return (
    <form
      {...formProps}
      method="get"
      role="search"
      className={classes}
      ref={resultsRef}
      onSubmit={handleSubmit}
    >
      {isDebouncing || isLoading ? (
        <Loader className={st.SearchField__loader} />
      ) : (
        <MagnifierImg className={st.SearchField__magnifier} aria-hidden="true" />
      )}
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        className={st.SearchField__input}
        placeholder="Поиск"
        aria-label="Поиск фильмов"
        aria-autocomplete="list"
        aria-expanded={showResults && Boolean(data?.length)}
        aria-controls="movie-search-results"
        aria-activedescendant={activeResult ? `search-result-${activeResult.id}` : undefined}
        aria-busy={isDebouncing || isLoading}
        autoComplete="off"
        value={query}
        onChange={handleOnInputChange}
        onKeyDown={handleInputKeyDown}
      />

      {Boolean(query.length) && (
        <button
          type="button"
          className={st['SearchField__clear-btn']}
          onClick={handleOnClearQuery}
          aria-label="Очистить поиск"
        >
          <CrossImg aria-hidden="true" />
        </button>
      )}

      {showResults && (
        <div className={st.SearchField__results}>
          {error ? (
            <div className={st.SearchField__error} role="alert">
              <p>{getApiErrorMessage(error, 'Не удалось выполнить поиск')}</p>
              <Button variant={VariantEnum.SECONDARY} onClick={() => void refetch()}>
                Повторить
              </Button>
            </div>
          ) : data?.length === 0 ? (
            <p className={st['SearchField__empty-result']} role="status">
              Ничего не найдено
            </p>
          ) : (
            <ul
              ref={resultsListRef}
              id="movie-search-results"
              className={st['SearchField__results-list']}
              role="listbox"
            >
              {data?.map(item => (
                <li key={item.id} className={st['SearchField__results-item']} role="presentation">
                  <SearchResultItem
                    {...item}
                    isActive={item.id === activeId}
                    onClick={closeSearch}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
};
