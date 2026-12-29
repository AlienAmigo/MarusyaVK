// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Footer } from './Footer';
import { footerConfig } from './config';

afterEach(cleanup);

describe('Footer social links', () => {
  it('gives every external social link an accessible name and safe target attributes', () => {
    render(<Footer />);

    for (const item of footerConfig) {
      const link = screen.getByRole('link', { name: item.label });
      expect(link.getAttribute('href')).toBe(item.href);
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
  });
});
