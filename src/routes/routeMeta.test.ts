import { describe, expect, it } from 'vitest';
import { getRouteMeta } from './routeMeta';

describe('getRouteMeta', () => {
  it('returns distinct titles for main routes', () => {
    const paths = [
      '/',
      '/genres',
      '/genre/drama',
      '/film/42',
      '/profile',
      '/profile/favorites',
      '/profile/settings',
      '/auth',
      '/register',
      '/unknown-path',
    ];

    const titles = paths.map(path => getRouteMeta(path).title);
    expect(new Set(titles).size).toBe(paths.length);

    for (const path of paths) {
      expect(getRouteMeta(path).description.length).toBeGreaterThan(0);
    }
  });

  it('normalizes trailing slash and formats genre slug', () => {
    expect(getRouteMeta('/genres/').title).toBe(getRouteMeta('/genres').title);
    expect(getRouteMeta('/genre/stand-up').title).toContain('Stand-up');
    expect(getRouteMeta('/genre/%D0%B4%D1%80%D0%B0%D0%BC%D0%B0').title).toContain('Драма');
    expect(getRouteMeta('/genre/%E0%A4%A').title).toContain('%');
  });
});
