// @vitest-environment jsdom

import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModalWindow } from './ModalWindow';

afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
});

describe('ModalWindow', () => {
  it('exposes dialog semantics with an accessible name', () => {
    render(
      <ModalWindow ariaLabel="Авторизация">
        <p>Содержимое</p>
      </ModalWindow>
    );

    const dialog = screen.getByRole('dialog', { name: 'Авторизация' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });

  it('prefers aria-labelledby over aria-label', () => {
    render(
      <ModalWindow ariaLabel="Не используется" ariaLabelledBy="page-title">
        <p>Содержимое</p>
      </ModalWindow>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-labelledby')).toBe('page-title');
    expect(dialog.getAttribute('aria-label')).toBeNull();
  });

  it('close button has an accessible name and calls closeModal', () => {
    const closeModal = vi.fn();
    render(
      <ModalWindow closeModal={closeModal}>
        <p>Содержимое</p>
      </ModalWindow>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape by default and keeps the behavior configurable', () => {
    const closeModal = vi.fn();
    const { rerender } = render(
      <ModalWindow closeModal={closeModal}>
        <p>Содержимое</p>
      </ModalWindow>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closeModal).toHaveBeenCalledTimes(1);

    rerender(
      <ModalWindow closeModal={closeModal} enableCloseOnEscapeKeydown={false}>
        <p>Содержимое</p>
      </ModalWindow>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it('moves initial focus inside the dialog and traps Tab at the edges', () => {
    render(
      <ModalWindow>
        <button>Первый</button>
        <button>Второй</button>
      </ModalWindow>
    );

    const closeButton = screen.getByRole('button', { name: 'Закрыть' });
    const first = screen.getByRole('button', { name: 'Первый' });
    const second = screen.getByRole('button', { name: 'Второй' });

    // Первый фокусируемый элемент диалога — его кнопка закрытия.
    expect(document.activeElement).toBe(closeButton);

    // Tab с последнего элемента перехватывается и возвращает фокус на первый.
    second.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);

    // Shift+Tab с первого элемента перехватывается и переходит на последний.
    closeButton.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(second);

    // Shift+Tab не с первого элемента не перехватывается (поведение браузера).
    first.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(first);
  });

  it('includes iframes in the tab order so keyboard users can reach embedded players', () => {
    render(
      <ModalWindow>
        <iframe title="Трейлер" src="https://www.youtube.com/embed/dQw4w9WgXcQ" />
      </ModalWindow>
    );

    const closeButton = screen.getByRole('button', { name: 'Закрыть' });
    const player = screen.getByTitle('Трейлер');

    expect(document.activeElement).toBe(closeButton);

    // Tab с iframe (последний элемент) перехватывается и возвращает фокус на первый.
    player.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);
  });

  it('keeps the scroll lock until the last dialog closes and handles only the top one', () => {
    const closeBottom = vi.fn();
    const closeTop = vi.fn();

    const { unmount, rerender } = render(
      <>
        <ModalWindow closeModal={closeBottom} data-testid="bottom">
          <p>Нижний диалог</p>
        </ModalWindow>
        <ModalWindow closeModal={closeTop} data-testid="top">
          <p>Верхний диалог</p>
        </ModalWindow>
      </>
    );

    expect(document.body.style.overflow).toBe('hidden');

    // Escape обрабатывает только верхний диалог.
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closeTop).toHaveBeenCalledTimes(1);
    expect(closeBottom).not.toHaveBeenCalled();

    // Клик вне диалогов тоже закрывает только верхний.
    fireEvent.mouseDown(document.body);
    expect(closeTop).toHaveBeenCalledTimes(2);
    expect(closeBottom).not.toHaveBeenCalled();

    // Закрытие верхнего диалога не разблокирует фон, пока открыт нижний.
    rerender(
      <>
        <ModalWindow closeModal={closeBottom}>
          <p>Нижний диалог</p>
        </ModalWindow>
      </>
    );
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('skips hidden iframes in the tab order while content is loading', () => {
    render(
      <ModalWindow>
        <button>Первый</button>
        <iframe title="Скрытый плеер" src="about:blank" hidden />
      </ModalWindow>
    );

    const closeButton = screen.getByRole('button', { name: 'Закрыть' });
    const first = screen.getByRole('button', { name: 'Первый' });

    // Скрытый iframe исключён: последним видимым элементом остаётся «Первый».
    first.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);
  });

  it('survives StrictMode double-mounting without duplicating the scroll lock', () => {
    const { unmount } = render(
      <StrictMode>
        <ModalWindow>
          <p>Содержимое</p>
        </ModalWindow>
      </StrictMode>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('returns focus to the trigger after StrictMode mounts two dialogs and both close', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = render(
      <StrictMode>
        <ModalWindow closeModal={() => {}}>
          <p>Нижний диалог</p>
        </ModalWindow>
        <ModalWindow closeModal={() => {}}>
          <p>Верхний диалог</p>
        </ModalWindow>
      </StrictMode>
    );

    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();

    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });

  it('does not move focus to the background when a lower dialog unmounts first', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender, unmount } = render(
      <>
        <ModalWindow closeModal={() => {}}>
          <p>Нижний диалог</p>
        </ModalWindow>
        <ModalWindow closeModal={() => {}}>
          <p>Верхний диалог</p>
        </ModalWindow>
      </>
    );

    // Нижний диалог размонтируется раньше верхнего (не-LIFO порядок).
    rerender(
      <ModalWindow closeModal={() => {}}>
        <p>Верхний диалог</p>
      </ModalWindow>
    );

    const topDialog = screen.getByRole('dialog');
    expect(document.body.style.overflow).toBe('hidden');
    expect(topDialog.contains(document.activeElement)).toBe(true);

    unmount();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });

  it('locks body scroll while open and restores focus on close', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = render(
      <ModalWindow>
        <p>Содержимое</p>
      </ModalWindow>
    );

    expect(document.body.style.overflow).toBe('hidden');

    unmount();

    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });
});
