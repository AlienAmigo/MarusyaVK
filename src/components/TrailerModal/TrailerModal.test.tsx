// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TrailerModal } from './TrailerModal';
import {
  YOU_TUBE_PLAYER_TIMEOUT_MS,
  type IYouTubePlayer,
  type IYouTubePlayerOptions,
} from './youTubePlayer';

interface IPlayerInstance {
  player: IYouTubePlayer;
  iframe: HTMLIFrameElement;
  options: IYouTubePlayerOptions;
}

const installYouTubeApi = () => {
  const instances: IPlayerInstance[] = [];

  class PlayerMock implements IYouTubePlayer {
    destroy = vi.fn();

    constructor(iframe: HTMLIFrameElement, options: IYouTubePlayerOptions) {
      instances.push({ player: this, iframe, options });
    }
  }

  window.YT = { Player: PlayerMock };
  return instances;
};

afterEach(() => {
  cleanup();
  document.head
    .querySelectorAll('script[src="https://www.youtube.com/iframe_api"]')
    .forEach(script => script.remove());
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('TrailerModal', () => {
  it('uses the IFrame API, retries playback errors and destroys the player on cleanup', () => {
    const instances = installYouTubeApi();
    const { unmount } = render(
      <TrailerModal youTubeId="abc 123" movieTitle="Movie" closeModal={() => {}} />
    );

    const iframe = screen.getByTitle('Трейлер фильма «Movie»');
    const src = iframe.getAttribute('src') ?? '';

    expect(src).toBe(
      'https://www.youtube.com/embed/abc%20123?rel=0&showinfo=0&autoplay=1&enablejsapi=1'
    );
    expect(src).not.toContain('&amp;');
    expect(iframe.className).toContain('TrailerModal__video--loading');
    expect(instances).toHaveLength(1);
    expect(instances[0].iframe).toBe(iframe);

    act(() => {
      instances[0].options.events.onReady({ target: instances[0].player });
    });
    expect(iframe.className).not.toContain('TrailerModal__video--loading');

    act(() => {
      instances[0].options.events.onError({ data: 150, target: instances[0].player });
    });

    expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить трейлер.');
    expect(instances[0].player.destroy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    const retriedIframe = screen.getByTitle('Трейлер фильма «Movie»');
    expect(retriedIframe).not.toBe(iframe);
    expect(instances).toHaveLength(2);
    expect(instances[1].iframe).toBe(retriedIframe);
    expect(retriedIframe.className).toContain('TrailerModal__video--loading');

    unmount();
    expect(instances[1].player.destroy).toHaveBeenCalledTimes(1);
  });

  it('requests the API script again after a script loading error', () => {
    render(<TrailerModal youTubeId="abc123" movieTitle="Movie" closeModal={() => {}} />);

    const firstScript = document.head.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    expect(firstScript).not.toBeNull();

    if (!firstScript) {
      throw new Error('YouTube API script was not created');
    }

    fireEvent.error(firstScript);
    expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить трейлер.');
    expect(firstScript.isConnected).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    const secondScript = document.head.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    expect(secondScript).not.toBeNull();
    expect(secondScript).not.toBe(firstScript);

    const instances = installYouTubeApi();
    act(() => window.onYouTubeIframeAPIReady?.());

    expect(instances).toHaveLength(1);
    act(() => {
      instances[0].options.events.onReady({ target: instances[0].player });
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByTitle('Трейлер фильма «Movie»')).toBe(instances[0].iframe);
  });

  it('stops waiting after a timeout and starts a fresh timer on retry', () => {
    vi.useFakeTimers();
    const instances = installYouTubeApi();
    render(<TrailerModal youTubeId="abc123" closeModal={() => {}} />);

    act(() => {
      vi.advanceTimersByTime(YOU_TUBE_PLAYER_TIMEOUT_MS);
    });

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(instances[0].player.destroy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(instances).toHaveLength(2);

    act(() => {
      vi.advanceTimersByTime(YOU_TUBE_PLAYER_TIMEOUT_MS - 1);
    });
    expect(screen.queryByRole('alert')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(instances[1].player.destroy).toHaveBeenCalledTimes(1);
  });

  it('explains that a trailer is unavailable without an ID', () => {
    render(<TrailerModal youTubeId=" " closeModal={() => {}} />);

    expect(screen.getByRole('status').textContent).toBe('Трейлер недоступен');
    expect(screen.queryByTitle('Трейлер фильма')).toBeNull();
    expect(
      document.head.querySelector('script[src="https://www.youtube.com/iframe_api"]')
    ).toBeNull();
  });

  it('keeps the loaded player reachable from the keyboard inside the dialog', () => {
    const instances = installYouTubeApi();
    render(<TrailerModal youTubeId="abc123" movieTitle="Movie" closeModal={() => {}} />);

    act(() => {
      instances[0].options.events.onReady({ target: instances[0].player });
    });

    const dialog = screen.getByRole('dialog', { name: 'Трейлер фильма «Movie»' });
    const player = screen.getByTitle('Трейлер фильма «Movie»');
    const closeButton = screen.getByRole('button', { name: 'Закрыть' });

    // Фокус при открытии уже внутри диалога, а Tab с плеера возвращается на кнопку закрытия.
    expect(dialog.contains(document.activeElement)).toBe(true);

    player.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);
  });
});
