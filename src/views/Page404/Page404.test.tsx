// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import Page404 from './Page404';

afterEach(cleanup);

describe('Page404', () => {
  it('renders a heading, an explanation and a link to home', () => {
    render(
      <MemoryRouter>
        <Page404 />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeTruthy();
    expect(screen.getByText(/по этому адресу не существует/)).toBeTruthy();

    const homeLink = screen.getByRole('link', { name: 'Перейти на главную' });
    expect(homeLink.getAttribute('href')).toBe('/');
  });
});
