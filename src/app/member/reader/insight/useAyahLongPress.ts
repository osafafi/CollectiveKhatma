import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

export function useAyahLongPress(page: number, open?: (key: string) => void) {
  const pending = useRef<AbortController | null>(null);
  const swallow = useRef(false);
  useEffect(() => () => pending.current?.abort(), [page]);

  if (!open) return {};
  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      pending.current?.abort();
      swallow.current = false;
      const { pointerId, clientX, clientY } = event;
      const key = (event.target as Element).closest<HTMLElement>('[data-ayah]')?.dataset
        .ayah;
      if (!key || event.button > 0 || event.isPrimary === false) return;

      // Track outside the run too, without capturing the mouse away from text selection.
      const controller = new AbortController();
      pending.current = controller;
      const cancel = () => controller.abort();
      const options = { capture: true, signal: controller.signal };
      window.addEventListener(
        'pointermove',
        (move) => {
          if (
            move.pointerId === pointerId &&
            Math.hypot(move.clientX - clientX, move.clientY - clientY) > 10
          )
            cancel();
        },
        options,
      );
      for (const name of ['pointerup', 'pointercancel', 'pointerdown', 'scroll']) {
        window.addEventListener(name, cancel, options);
      }
      window.addEventListener('blur', cancel, { signal: controller.signal });
      const timer = window.setTimeout(() => {
        cancel();
        if (window.getSelection()?.isCollapsed === false) return;
        swallow.current = true;
        open(key);
        try {
          navigator.vibrate?.(10);
        } catch {
          // Haptics are optional.
        }
      }, 450);
      controller.signal.addEventListener('abort', () => window.clearTimeout(timer));
    },
    onClickCapture(event: MouseEvent) {
      if (!swallow.current) return;
      swallow.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu(event: MouseEvent) {
      if (
        (event.target as Element).closest('.ayah') &&
        window.matchMedia?.('(pointer: coarse)').matches
      )
        event.preventDefault();
    },
  };
}
