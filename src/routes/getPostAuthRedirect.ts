import { basicRoutesEnum } from './index';

interface RedirectLocation {
  pathname: string;
  search: string;
  hash: string;
}

const isRedirectLocation = (value: unknown): value is RedirectLocation => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const location = value as Record<string, unknown>;

  return (
    typeof location.pathname === 'string' &&
    typeof location.search === 'string' &&
    typeof location.hash === 'string'
  );
};

const isSafeInternalPath = (pathname: string): boolean => {
  return (
    pathname.startsWith('/') &&
    !pathname.startsWith('//') &&
    !pathname.includes('\\') &&
    pathname !== basicRoutesEnum.AUTH &&
    pathname !== basicRoutesEnum.REGISTER
  );
};

export const getPostAuthRedirect = (state: unknown): string => {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return basicRoutesEnum.PROFILE;
  }

  const from = (state as { from?: unknown }).from;

  if (!isRedirectLocation(from) || !isSafeInternalPath(from.pathname)) {
    return basicRoutesEnum.PROFILE;
  }

  return `${from.pathname}${from.search}${from.hash}`;
};
