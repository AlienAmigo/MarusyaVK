// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { BackButton } from './BackButton';

afterEach(cleanup);

describe('BackButton', () => {
  it('exposes an accessible name for the icon-only button', () => {
    render(
      <MemoryRouter>
        <BackButton />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Назад' })).toBeTruthy();
  });
});
