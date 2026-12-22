// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Loader } from './Loader';

afterEach(cleanup);

describe('Loader', () => {
  it('announces loading through a status role when label is provided', () => {
    render(<Loader label="Загрузка фильмов" />);

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Загрузка фильмов');
  });

  it('stays decorative without a label so it does not affect card and link names', () => {
    const { container } = render(<Loader />);

    expect(screen.queryByRole('status')).toBeNull();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
