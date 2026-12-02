// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { MovieCard } from './MovieCard';
import { MovieCardThemeEnum } from './types';

afterEach(cleanup);

describe('MovieCard themes', () => {
  it.each([
    [MovieCardThemeEnum.BASIC, 'MovieCard--theme--basic'],
    [MovieCardThemeEnum.TOP10, 'MovieCard--theme--top10'],
  ])('applies the %s theme class', (theme, themeClass) => {
    render(
      <MemoryRouter>
        <MovieCard
          id={7}
          posterUrl="/poster.jpg"
          alt="Movie"
          theme={theme}
          loading="lazy"
          className="custom-card"
        />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Movie' });
    expect(link.getAttribute('href')).toBe('/film/7');
    expect(link.className).toContain(themeClass);
    expect(link.className).toContain('custom-card');
    expect(link.className).not.toContain('undefined');
    expect(link.className).not.toContain('`');
    expect(screen.getByRole('img', { name: 'Movie' }).getAttribute('loading')).toBe('lazy');
  });
});
