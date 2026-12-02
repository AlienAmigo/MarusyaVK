import { describe, expect, it } from 'vitest';
import { getPostAuthRedirect } from './getPostAuthRedirect';

describe('getPostAuthRedirect', () => {
  it('falls back to the profile when there is no source location', () => {
    expect(getPostAuthRedirect(null)).toBe('/profile');
    expect(getPostAuthRedirect({})).toBe('/profile');
  });

  it('restores an internal location with search and hash', () => {
    const state = {
      from: {
        pathname: '/profile/settings',
        search: '?tab=account',
        hash: '#session',
      },
    };

    expect(getPostAuthRedirect(state)).toBe('/profile/settings?tab=account#session');
  });

  it('restores a movie page after liking it while anonymous', () => {
    const state = {
      from: { pathname: '/film/123', search: '', hash: '' },
    };

    expect(getPostAuthRedirect(state)).toBe('/film/123');
  });

  it.each([
    ['external URL', 'https://example.com/phishing'],
    ['protocol-relative URL', '//example.com/phishing'],
    ['backslash-prefixed URL', '/\\example.com/phishing'],
    ['auth page', '/auth'],
    ['registration page', '/register'],
  ])('rejects %s as a redirect target', (_, pathname) => {
    const state = { from: { pathname, search: '', hash: '' } };

    expect(getPostAuthRedirect(state)).toBe('/profile');
  });
});
