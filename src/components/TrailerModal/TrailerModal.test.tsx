// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TrailerModal } from './TrailerModal';

afterEach(cleanup);

describe('TrailerModal', () => {
  it('builds a valid URL, exposes iframe title and retries loading errors', () => {
    render(<TrailerModal youTubeId="abc 123" movieTitle="Movie" closeModal={() => {}} />);

    const iframe = screen.getByTitle('Трейлер фильма «Movie»');
    const src = iframe.getAttribute('src') ?? '';

    expect(src).toBe('https://www.youtube.com/embed/abc%20123?rel=0&showinfo=0&autoplay=1');
    expect(src).not.toContain('&amp;');
    expect(iframe.className).toContain('TrailerModal__video--loading');

    fireEvent.load(iframe);
    expect(iframe.className).not.toContain('TrailerModal__video--loading');

    fireEvent(iframe, new Event('error', { bubbles: true }));
    expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить трейлер.');

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    const retriedIframe = screen.getByTitle('Трейлер фильма «Movie»');
    expect(retriedIframe).not.toBe(iframe);
    expect(retriedIframe.className).toContain('TrailerModal__video--loading');
  });

  it('explains that a trailer is unavailable without an ID', () => {
    render(<TrailerModal youTubeId=" " closeModal={() => {}} />);

    expect(screen.getByRole('status').textContent).toBe('Трейлер недоступен');
    expect(screen.queryByTitle('Трейлер фильма')).toBeNull();
  });
});
