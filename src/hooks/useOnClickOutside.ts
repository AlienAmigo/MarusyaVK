import type { RefObject } from 'react';

/** hooks */
import { useEventListener } from '@hooks/useEventListener';

type Handler = (event: MouseEvent) => void;
type ElementRef = RefObject<HTMLElement | null>;

export function useOnClickOutside(
  element: ElementRef | readonly ElementRef[] | null,
  handler?: Handler,
  mouseEvent: 'mousedown' | 'mouseup' = 'mousedown'
): void {
  useEventListener(mouseEvent, (event: MouseEvent) => {
    const elements = Array.isArray(element) ? element : [element];

    for (const current of elements) {
      if (current?.current?.contains(event.target as Node)) {
        return;
      }
    }

    handler?.(event);
  });
}
