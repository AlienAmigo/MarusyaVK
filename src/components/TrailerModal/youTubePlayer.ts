export const YOU_TUBE_PLAYER_TIMEOUT_MS = 10_000;

const YOU_TUBE_API_URL = 'https://www.youtube.com/iframe_api';

export interface IYouTubePlayer {
  destroy: () => void;
}

export interface IYouTubePlayerEvent {
  target: IYouTubePlayer;
}

export interface IYouTubePlayerErrorEvent extends IYouTubePlayerEvent {
  data: number;
}

export interface IYouTubePlayerOptions {
  events: {
    onReady: (event: IYouTubePlayerEvent) => void;
    onError: (event: IYouTubePlayerErrorEvent) => void;
  };
}

export interface IYouTubeApi {
  Player: new (iframe: HTMLIFrameElement, options: IYouTubePlayerOptions) => IYouTubePlayer;
}

declare global {
  interface Window {
    YT?: IYouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface IYouTubePlayerHandlers {
  iframe: HTMLIFrameElement;
  videoTitle: string;
  onReady: () => void;
  onError: () => void;
}

export const initializeYouTubePlayer = ({
  iframe,
  videoTitle,
  onReady,
  onError,
}: IYouTubePlayerHandlers) => {
  let player: IYouTubePlayer | null = null;
  let script: HTMLScriptElement | null = null;
  let scriptIsPending = false;
  let previousApiReady: (() => void) | undefined;
  let timeoutId: number | undefined;
  let disposed = false;

  const clearPlayerTimeout = () => {
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  const restoreApiCallback = () => {
    if (window.onYouTubeIframeAPIReady !== handleApiReady) {
      return;
    }

    if (previousApiReady) {
      window.onYouTubeIframeAPIReady = previousApiReady;
    } else {
      delete window.onYouTubeIframeAPIReady;
    }
  };

  const dispose = () => {
    if (disposed) {
      return;
    }

    disposed = true;
    clearPlayerTimeout();

    if (scriptIsPending && script) {
      script.removeEventListener('error', handleScriptError);
      script.remove();
      scriptIsPending = false;
      restoreApiCallback();
    }

    const activePlayer = player;
    player = null;
    activePlayer?.destroy();
  };

  const fail = () => {
    if (disposed) {
      return;
    }

    dispose();
    onError();
  };

  const handleReady = (event: IYouTubePlayerEvent) => {
    if (disposed) {
      return;
    }

    player = event.target;
    iframe.title = videoTitle;
    clearPlayerTimeout();
    onReady();
  };

  const createPlayer = () => {
    if (disposed) {
      return;
    }

    const api = window.YT;
    if (!api || typeof api.Player !== 'function') {
      fail();
      return;
    }

    try {
      const createdPlayer = new api.Player(iframe, {
        events: {
          onReady: handleReady,
          onError: fail,
        },
      });

      if (disposed) {
        createdPlayer.destroy();
      } else {
        player = createdPlayer;
      }
    } catch {
      fail();
    }
  };

  function handleApiReady() {
    if (disposed) {
      return;
    }

    scriptIsPending = false;
    script?.removeEventListener('error', handleScriptError);
    restoreApiCallback();
    createPlayer();
    previousApiReady?.();
  }

  function handleScriptError() {
    fail();
  }

  timeoutId = window.setTimeout(fail, YOU_TUBE_PLAYER_TIMEOUT_MS);

  if (window.YT && typeof window.YT.Player === 'function') {
    createPlayer();
  } else {
    previousApiReady = window.onYouTubeIframeAPIReady;
    script = document.createElement('script');
    script.src = YOU_TUBE_API_URL;
    script.async = true;
    scriptIsPending = true;
    script.addEventListener('error', handleScriptError);
    window.onYouTubeIframeAPIReady = handleApiReady;
    document.head.append(script);
  }

  return dispose;
};
