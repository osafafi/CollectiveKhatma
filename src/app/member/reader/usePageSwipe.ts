import { useRef, type PointerEvent } from 'react';

/** Which way the reader moves: `next` is the following mushaf page. */
export type PageTurn = 'next' | 'prev';

/** Sideways travel before a touch counts as a page swipe rather than a tap. */
const SWIPE_START_PX = 12;
/** Sideways travel that turns the page when the finger lifts. */
const SWIPE_COMMIT_PX = 64;
/** The page follows the finger at this share of its travel. */
const FOLLOW = 0.45;
/** With no page that way, it barely gives: the book has ended. */
const RESISTED_FOLLOW = 0.12;
/** The part of the frame that moves: the page, not its book edge. */
const PAGE_CONTENT = '[data-page-content]';

interface PageSwipeOptions {
  /** Turn the page. Omit to switch the gesture off. */
  onTurn?: (turn: PageTurn) => void;
  canNext: boolean;
  canPrev: boolean;
}

/**
 * Swipe sideways to turn the page, as in the printed mushaf: the next page
 * lies to the left, so dragging the page to the right brings it in, and
 * dragging left goes back. Touch and pen only; a mouse drag stays a text
 * selection. The element needs `touch-action: pan-y` so the browser keeps
 * vertical scrolling and hands sideways travel to these handlers.
 *
 * The handlers go on the page frame. While the finger is down, the frame's
 * `[data-page-content]` child follows it through inline styles (no
 * re-render); `data-swiping` lets the stylesheet drop its transition for that
 * time and animate the settle afterwards.
 */
export function usePageSwipe({ onTurn, canNext, canPrev }: PageSwipeOptions) {
  const touch = useRef<{
    id: number;
    x: number;
    y: number;
    swiping: boolean;
    content: HTMLElement | null;
  }>(null);

  function release(): void {
    const content = touch.current?.content;
    touch.current = null;
    if (!content) return;
    delete content.dataset.swiping;
    content.style.transform = '';
    content.style.opacity = '';
  }

  if (!onTurn) return {};

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // A second finger is a pinch, not a swipe.
      release();
      if (event.pointerType === 'mouse' || !event.isPrimary) return;
      touch.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        swiping: false,
        content: event.currentTarget.querySelector<HTMLElement>(PAGE_CONTENT),
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const start = touch.current;
      if (!start || start.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!start.swiping) {
        // Mostly vertical travel is a scroll; leave it to the browser.
        if (Math.abs(dy) > SWIPE_START_PX && Math.abs(dy) >= Math.abs(dx))
          return release();
        if (Math.abs(dx) < SWIPE_START_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        start.swiping = true;
      }
      const { content } = start;
      if (!content) return;
      const allowed = dx > 0 ? canNext : canPrev;
      content.dataset.swiping = '';
      content.style.transform = `translateX(${Math.round(dx * (allowed ? FOLLOW : RESISTED_FOLLOW))}px)`;
      content.style.opacity = allowed
        ? String(Math.max(0.55, 1 - Math.abs(dx) / 480))
        : '';
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const start = touch.current;
      if (!start || start.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const turn: PageTurn = dx > 0 ? 'next' : 'prev';
      const commit =
        start.swiping &&
        Math.abs(dx) >= SWIPE_COMMIT_PX &&
        (turn === 'next' ? canNext : canPrev);
      release();
      if (commit) onTurn(turn);
    },
    onPointerCancel: release,
  };
}
