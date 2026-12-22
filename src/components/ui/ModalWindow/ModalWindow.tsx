import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// components
import CloseImg from './assets/close.svg?react';

// types
import { ModalWindowThemeEnum } from '@components/ui/ModalWindow/types';

// hooks
import { useOnClickOutside } from '@hooks/useOnClickOutside';
import { useEventListener } from '@hooks/useEventListener';

import classNames from 'classnames';

export interface IModalWindowProps extends React.PropsWithChildren {
  closeModal?: () => void;
  className?: string;
  bodyClassName?: string;
  children?: React.ReactNode;
  enableCloseByOutsideClick?: boolean;
  enableCloseOnEscapeKeydown?: boolean;
  theme?: ModalWindowThemeEnum;
  /** Доступное имя диалога. Используется, если не задано ariaLabelledBy. */
  ariaLabel?: string;
  /** id элемента с заголовком диалога; имеет приоритет над ariaLabel. */
  ariaLabelledBy?: string;
}

import st from './ModalWindow.module.scss';

// Интерактивные элементы, участвующие в фокус-трапе диалога.
// iframe включён, чтобы Tab мог попасть во встроенный плеер (YouTube).
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

// Стек открытых диалогов и счётчик блокировки прокрутки: обработчики
// (Escape, outside-click, фокус-трап) активны только у верхнего диалога,
// а фон остаётся заблокированным, пока открыт хотя бы один диалог.
const modalStack: HTMLDivElement[] = [];
// Элемент, сфокусированный до открытия нижнего диалога текущего стека:
// ему возвращается фокус, когда закрывается последний диалог.
let modalSessionFocusTarget: HTMLElement | null = null;
let scrollLockCount = 0;
let scrollLockPreviousOverflow = '';

const isTopModal = (modalElement: HTMLDivElement | null) =>
  modalElement !== null && modalStack[modalStack.length - 1] === modalElement;

// Элемент участвует в трапе только если он реально виден: скрытый классом
// (например, loading-iframe трейлера) iframe не должен получать фокус.
const isElementVisible = (element: HTMLElement): boolean => {
  if (element.hidden) return false;

  const style = window.getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden';
};

const lockScroll = () => {
  if (scrollLockCount === 0) {
    scrollLockPreviousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;
};

const unlockScroll = () => {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.overflow = scrollLockPreviousOverflow;
  }
};

export const ModalWindow: React.FC<IModalWindowProps> = ({
  children,
  closeModal = () => {},
  className,
  bodyClassName,
  enableCloseByOutsideClick = true,
  enableCloseOnEscapeKeydown = true,
  theme = ModalWindowThemeEnum.BASIC,
  ariaLabel,
  ariaLabelledBy,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  // Элемент, которому возвращается фокус, фиксируется один раз за монтирование:
  // повторный setup StrictMode не должен пересохранять фокус внутри другого диалога.
  const initialActiveElementRef = useRef<Element | null>(null);

  useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape' && enableCloseOnEscapeKeydown && isTopModal(modalRef.current)) {
      closeModal();
    }
  });

  useOnClickOutside(
    modalRef as React.RefObject<HTMLElement>,
    enableCloseByOutsideClick
      ? () => {
          // Закрывает только верхний диалог, даже когда диалогов несколько.
          if (isTopModal(modalRef.current)) closeModal();
        }
      : undefined
  );

  // Диалог должен держать фокус внутри себя, блокировать фон и при закрытии
  // возвращать фокус на элемент, открывший модальное окно.
  useEffect(() => {
    const modalElement = modalRef.current;
    if (!modalElement) return;

    if (initialActiveElementRef.current === null) {
      initialActiveElementRef.current = document.activeElement;
    }
    const previousActiveElement = initialActiveElementRef.current;
    if (modalStack.length === 0) {
      modalSessionFocusTarget =
        previousActiveElement instanceof HTMLElement ? previousActiveElement : null;
    }
    modalStack.push(modalElement);
    lockScroll();

    const getFocusableElements = () =>
      Array.from(modalElement.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        isElementVisible
      );

    const initialFocusable = getFocusableElements();
    (initialFocusable[0] ?? modalElement).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !isTopModal(modalElement)) return;

      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        modalElement.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      const isFocusInside = activeElement instanceof Node && modalElement.contains(activeElement);

      if (event.shiftKey) {
        if (!isFocusInside || activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!isFocusInside || activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);

      // Фокус возвращает только диалог, бывший верхним: при размонтировании
      // нижнего диалога фокус должен остаться внутри оставшегося открытого.
      const wasTopModal = isTopModal(modalElement);
      const stackIndex = modalStack.indexOf(modalElement);
      if (stackIndex !== -1) {
        modalStack.splice(stackIndex, 1);
      }
      unlockScroll();

      if (wasTopModal) {
        // Закрыт последний диалог: возвращаем фокус элементу до начала «модальной сессии».
        if (modalStack.length === 0) {
          const sessionTarget =
            modalSessionFocusTarget?.isConnected === true
              ? modalSessionFocusTarget
              : previousActiveElement instanceof HTMLElement && previousActiveElement.isConnected
                ? previousActiveElement
                : null;
          modalSessionFocusTarget = null;
          sessionTarget?.focus();
        } else if (
          previousActiveElement instanceof HTMLElement &&
          previousActiveElement.isConnected
        ) {
          // Остаются открытые диалоги: фокус уходит в нижний из сохранённого элемента.
          previousActiveElement.focus();
        }
      }
    };
  }, []);

  const wrapperClasses = classNames(st.modalWindow, st[`modalWindow--theme--${theme}`]);
  const windowClasses = classNames(st.modalWindow__window, className);
  const bodyClasses = classNames(st.modalWindow__body, bodyClassName);

  return createPortal(
    <div className={wrapperClasses}>
      <div
        className={windowClasses}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabelledBy ? undefined : ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
      >
        <button className={st['modalWindow__close-btn']} onClick={closeModal} aria-label="Закрыть">
          <CloseImg className={st['modalWindow__close-icon']} aria-hidden="true" />
        </button>
        <div className={bodyClasses}>{children}</div>
      </div>
    </div>,
    document.body
  );
};
