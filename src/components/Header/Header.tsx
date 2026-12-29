import React, { useRef, useState } from 'react';
import classNames from 'classnames';

import { NavLink } from 'react-router-dom';
import { SearchField } from '@components/SearchField';
import { Logo } from '@components/ui/Logo';
import GenresImg from './assets/gernes.svg?react';
import SearchImg from './assets/search.svg?react';
import UserImg from './assets/user.svg?react';

import { routesEnum } from '@/routes';

import st from './Header.module.scss';

import { useAuth } from '@hooks/api/useAuth.ts';

export interface IHeader {
  className?: string;
}

export const Header: React.FC<IHeader> = ({ className }) => {
  const { isAuthenticated, user } = useAuth();
  const [searchFieldMobileVisible, setSearchFieldMobileVisible] = useState<boolean>(false);
  const searchToggleButtonRef = useRef<HTMLButtonElement | null>(null);

  const classes = classNames('container', st.Header, className);

  const linkClasses = ({ isActive }: { isActive: boolean }) =>
    classNames(st['Header__nav-link'], { [st['Header__nav-link--active']]: isActive });
  const mainClasses = classNames(st['Header__nav-list']);

  const searchItemClasses = classNames(st['Header__search-item'], {
    [st['Header__search-item--visible-sm']]: searchFieldMobileVisible,
  });

  const toggleSearchFieldBtnClasses = classNames(st['Header__nav-item-icon'], {
    [st['Header__nav-item-icon--active']]: searchFieldMobileVisible,
  });

  const toggleSearchField = () => setSearchFieldMobileVisible(value => !value);

  const handleProfileClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (location.pathname.startsWith(routesEnum.PROFILE)) {
      e.preventDefault();
    }
  };

  return (
    <header className={classes}>
      <NavLink to={routesEnum.HOME} className={st['Header__logo-link']}>
        <Logo width={144} height={32} className={st.Header__logo} />
      </NavLink>
      <nav className={st.Header__nav}>
        <ul className={mainClasses}>
          <li className={classNames(st['Header__nav-item'], 'hidden-sm')}>
            <NavLink to={routesEnum.HOME} className={linkClasses}>
              <span className={st['Header__nav-item-title']}>Главная</span>
            </NavLink>
          </li>
          <li className={st['Header__nav-item']}>
            {/* На мобильном текст скрыт через display:none, поэтому имя ссылки дублирует aria-label. */}
            <NavLink to={routesEnum.GENRES} className={linkClasses} aria-label="Жанры">
              <span className={st['Header__nav-item-title']}>Жанры</span>
              <GenresImg className={st['Header__nav-item-icon']} aria-hidden="true" />
            </NavLink>
          </li>
          <li className={st['Header__nav-item']}>
            <button
              ref={searchToggleButtonRef}
              className={toggleSearchFieldBtnClasses}
              type={'button'}
              onClick={toggleSearchField}
              aria-label={searchFieldMobileVisible ? 'Закрыть поиск' : 'Открыть поиск'}
              aria-expanded={searchFieldMobileVisible}
              aria-controls="movie-search"
            >
              <SearchImg aria-hidden="true" />
            </button>
          </li>
          <li className={searchItemClasses}>
            <SearchField
              id="movie-search"
              toggleSearchField={() => setSearchFieldMobileVisible(false)}
              toggleButtonRef={searchToggleButtonRef}
            />
          </li>
          <li className={st['Header__nav-item']}>
            {isAuthenticated ? (
              <NavLink
                to={routesEnum.PROFILE}
                end={false}
                onClick={handleProfileClick}
                className={linkClasses}
                aria-label={user?.name || 'Профиль'}
              >
                <span className={st['Header__nav-item-title']}>{user?.name || 'Профиль'}</span>
                <UserImg className={st['Header__nav-item-icon']} aria-hidden="true" />
              </NavLink>
            ) : (
              <NavLink to={routesEnum.AUTH} className={st['Header__nav-link']} aria-label="Войти">
                <span className={st['Header__nav-item-title']}>Войти</span>
                <UserImg className={st['Header__nav-item-icon']} aria-hidden="true" />
              </NavLink>
            )}
          </li>
        </ul>
      </nav>
    </header>
  );
};
