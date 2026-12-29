import { basicRoutesEnum, profileRoutesEnum } from './index';

export interface IRouteMeta {
  title: string;
  description: string;
}

const SITE_NAME = 'MarusyaVK';
const DEFAULT_DESCRIPTION =
  'MarusyaVK — каталог фильмов: случайный фильм, Топ-10, поиск по названию, жанры, подробности и избранное.';

const formatGenreLabel = (rawGenre: string): string => {
  let genre = rawGenre;
  try {
    genre = decodeURIComponent(rawGenre);
  } catch {
    // Некорректный URI-процент оставляем как есть: заголовок всё равно будет читаемым.
  }
  return genre ? genre.charAt(0).toUpperCase() + genre.slice(1) : '';
};

/**
 * Возвращает уникальные title/description для маршрута без учёта query и hash.
 * Используется единой точкой в Layout, чтобы мета не зависели от lazy-загрузки страниц.
 */
export const getRouteMeta = (pathname: string): IRouteMeta => {
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  if (normalizedPath === basicRoutesEnum.HOME) {
    return {
      title: `${SITE_NAME} — фильмы онлайн`,
      description: DEFAULT_DESCRIPTION,
    };
  }

  if (normalizedPath === basicRoutesEnum.GENRES) {
    return {
      title: `Жанры фильмов — ${SITE_NAME}`,
      description: 'Каталог жанров фильмов MarusyaVK: выберите жанр и подберите фильм на вечер.',
    };
  }

  if (normalizedPath.startsWith(`${basicRoutesEnum.GENRE}/`)) {
    const genre = formatGenreLabel(normalizedPath.slice(`${basicRoutesEnum.GENRE}/`.length));
    return {
      title: genre ? `Жанр ${genre} — ${SITE_NAME}` : `Жанры фильмов — ${SITE_NAME}`,
      description: genre
        ? `Фильмы в жанре «${genre}» на MarusyaVK.`
        : `Список фильмов по жанрам на MarusyaVK.`,
    };
  }

  if (normalizedPath.startsWith(`${basicRoutesEnum.FILM}/`)) {
    return {
      title: `Фильм — ${SITE_NAME}`,
      description: `Описание, актёры, жанры, рейтинг и трейлер фильма на ${SITE_NAME}.`,
    };
  }

  if (normalizedPath === basicRoutesEnum.AUTH) {
    return {
      title: `Вход — ${SITE_NAME}`,
      description: `Вход в аккаунт ${SITE_NAME} для доступа к избранным фильмам.`,
    };
  }

  if (normalizedPath === basicRoutesEnum.REGISTER) {
    return {
      title: `Регистрация — ${SITE_NAME}`,
      description: `Создание аккаунта ${SITE_NAME}.`,
    };
  }

  if (normalizedPath === basicRoutesEnum.PROFILE) {
    return {
      title: `Мой аккаунт — ${SITE_NAME}`,
      description: `Избранные фильмы и настройки аккаунта ${SITE_NAME}.`,
    };
  }

  if (normalizedPath === basicRoutesEnum.PROFILE + profileRoutesEnum.FAVORITES) {
    return {
      title: `Избранные фильмы — ${SITE_NAME}`,
      description: `Список избранных фильмов в профиле ${SITE_NAME}.`,
    };
  }

  if (normalizedPath === basicRoutesEnum.PROFILE + profileRoutesEnum.SETTINGS) {
    return {
      title: `Настройки аккаунта — ${SITE_NAME}`,
      description: `Настройки профиля ${SITE_NAME}.`,
    };
  }

  return {
    title: `Страница не найдена — ${SITE_NAME}`,
    description: `Запрошенная страница не найдена. Перейдите на главную ${SITE_NAME}.`,
  };
};
