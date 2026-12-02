import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

export function useEventListener<TEvent extends Event = Event>(
  eventName: string,
  handler: (event: TEvent) => void,
  element?: RefObject<EventTarget | null>,
  options?: boolean | AddEventListenerOptions
) {
  const savedHandler = useRef(handler);

  useEffect(() => {
    savedHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    const targetElement = element?.current ?? window;

    if (!targetElement.addEventListener) {
      return;
    }

    const listener: EventListener = event => savedHandler.current(event as TEvent);

    targetElement.addEventListener(eventName, listener, options);

    return () => {
      targetElement.removeEventListener(eventName, listener, options);
    };
  }, [eventName, element, options]);
}
