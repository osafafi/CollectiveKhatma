import { useCallback, useRef, type PointerEvent } from 'react';
import type { MushafSide } from './readerPaging';

/** Which way the reader moves: `next` is the following mushaf page. */
export type PageTurn = 'next' | 'prev';

/** Sideways travel before a touch counts as a page swipe rather than a tap. */
const SWIPE_START_PX = 12;
/** Share of the page's width the finger must cover to turn it on release. */
const COMMIT_SHARE = 0.26;
/** …but never more than this, so a wide tablet page turns as easily. */
const COMMIT_MAX_PX = 110;
/** A flick this fast turns the page from much less travel. */
const FLICK_PX_PER_MS = 0.45;
const FLICK_MIN_PX = 28;
/** Speed is read over at least this long, so one jittery sample is no flick. */
const SPEED_SAMPLE_MS = 12;
/** A finger that rested this long before lifting was not flicking. */
const FLICK_STALE_MS = 120;
/** With no page that way, it barely gives: the book has ended. */
const RESISTED_FOLLOW = 0.14;
/** The longest the page takes to finish sliding once the finger lifts. */
const SETTLE_MS = 260;
const FOLD_SETTLE_MS = 320;
/** At full lift the curved back extends this share of the width past the finger. */
const FOLD_LEAD = 0.22;
/** Travel over which the sheet lifts to its full curvature. */
const FOLD_LIFT = 0.32;
const SETTLE_EASING = 'cubic-bezier(.2,.7,.3,1)';
/** If the reader never turns the page after a swipe, the track gives up. */
const STUCK_MS = 900;
/** The strip that carries the page and its two neighbours sideways. */
const PAGE_TRACK = '[data-page-track]';
/**
 * The strip of reader background between the open page and each neighbour
 * while they slide: two pages of a book never touch text to text. One turn
 * travels the page's width plus this.
 */
export const PAGE_GAP_PX = 28;

interface PageSwipeOptions {
  side?: MushafSide;
  /** Turn the page. Omit to switch the gesture off. */
  onTurn?: (turn: PageTurn) => void;
  canNext: boolean;
  canPrev: boolean;
  /** A touch has landed on the page: time to get the neighbours ready. */
  onArm?: () => void;
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  swiping: boolean;
  frame: HTMLElement;
  track: HTMLElement | null;
  width: number;
  folding: boolean;
  /** Last two samples, for the flick speed. */
  lastX: number;
  lastT: number;
  speed: number;
}

/** Whether sliding should happen at all (and whether timers can be trusted). */
function motionAllowed(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Swipe sideways to turn the page, as in the printed mushaf: the next page
 * lies to the left, so dragging to the right brings it in, and dragging left
 * goes back. Touch and pen only; a mouse drag stays a text selection. The
 * frame needs `touch-action: pan-y` so the browser keeps vertical scrolling
 * and hands sideways travel to these handlers.
 *
 * Across the spine the whole strip follows the finger. From the outer edge
 * the strip stays still and a travelling crease uncovers the neighbour.
 * `reset` drops either move back to rest without animation: the
 * frame calls it in the same commit that shows the new page, which is what
 * makes the hand-over invisible. It answers whether a swipe had just turned
 * the page, so the frame can scroll to the page's top in that same commit.
 */
export function usePageSwipe({
  onTurn,
  canNext,
  canPrev,
  onArm,
  side,
}: PageSwipeOptions) {
  const touch = useRef<Gesture | null>(null);
  const settle = useRef<{ timer: number; frame: HTMLElement; turned: boolean } | null>(
    null,
  );

  /**
   * Back to rest, instantly. Answers whether a swipe had just turned the page
   * and was waiting for the frame to show it.
   */
  const reset = useCallback((): boolean => {
    const pending = settle.current;
    settle.current = null;
    if (pending) {
      window.clearTimeout(pending.timer);
      clear(pending.frame);
    }
    const live = touch.current;
    touch.current = null;
    if (live) clear(live.frame);
    return pending?.turned ?? false;
  }, []);

  function settleTo(
    gesture: Gesture,
    offset: number,
    from: number,
    done: (frame: HTMLElement) => void,
  ): void {
    const { frame, track } = gesture;
    if (!track || !motionAllowed()) return done(frame);
    // Shorter travel left, shorter slide: a near-finished swipe never drags.
    const width = gesture.width;
    const share = Math.min(1, Math.abs(offset - from) / width);
    const duration = Math.round(
      (gesture.folding ? FOLD_SETTLE_MS : SETTLE_MS) * (0.45 + 0.55 * share),
    );
    const timing = `${duration}ms ${SETTLE_EASING}`;
    if (gesture.folding) {
      frame.style.setProperty('--fold-timing', timing);
      drawFold(frame, width, offset);
    } else {
      track.style.transition = `transform ${timing}`;
      track.style.transform = offset === 0 ? '' : `translate3d(${offset}px, 0, 0)`;
    }
    settle.current = {
      frame,
      turned: false,
      timer: window.setTimeout(() => {
        settle.current = null;
        done(frame);
      }, duration + 30),
    };
  }

  if (!onTurn) return { handlers: {}, reset };

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // A second finger is a pinch, not a swipe; a new touch ends any slide.
      reset();
      if (event.pointerType === 'mouse' || !event.isPrimary) return;
      onArm?.();
      const frame = event.currentTarget;
      touch.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        swiping: false,
        frame,
        track: frame.querySelector<HTMLElement>(PAGE_TRACK),
        width: 0,
        folding: false,
        lastX: event.clientX,
        lastT: event.timeStamp,
        speed: 0,
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const start = touch.current;
      if (!start || start.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!start.swiping) {
        // Mostly vertical travel is a scroll; leave it to the browser.
        if (Math.abs(dy) > SWIPE_START_PX && Math.abs(dy) >= Math.abs(dx)) {
          reset();
          return;
        }
        if (Math.abs(dx) < SWIPE_START_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        start.swiping = true;
        start.width = pageWidth(start.frame);
        start.frame.dataset.swiping = '';
        // The neighbour shows its top where the new page's top will be once
        // the reader has scrolled back up: nothing jumps when it lands.
        start.frame.style.setProperty('--peek-top', `${peekTop(start.frame)}px`);
      }
      const elapsed = event.timeStamp - start.lastT;
      if (elapsed >= SPEED_SAMPLE_MS) {
        start.speed = (event.clientX - start.lastX) / elapsed;
        start.lastX = event.clientX;
        start.lastT = event.timeStamp;
      }
      const { track } = start;
      if (!track) return;
      const allowed = dx > 0 ? canNext : canPrev;
      if (selectFold(start, dx, allowed, side)) {
        drawFold(start.frame, start.width, dx);
        return;
      }
      track.style.transition = 'none';
      track.style.transform = `translate3d(${Math.round(allowed ? dx : dx * RESISTED_FOLLOW)}px, 0, 0)`;
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const start = touch.current;
      if (!start || start.id !== event.pointerId) return;
      touch.current = null;
      if (!start.swiping) return;
      const dx = event.clientX - start.x;
      const turn: PageTurn = dx > 0 ? 'next' : 'prev';
      const allowed = turn === 'next' ? canNext : canPrev;
      const width = start.width;
      const flicked =
        event.timeStamp - start.lastT <= FLICK_STALE_MS &&
        Math.abs(dx) >= FLICK_MIN_PX &&
        Math.abs(start.speed) >= FLICK_PX_PER_MS &&
        Math.sign(start.speed) === Math.sign(dx);
      const far = Math.abs(dx) >= Math.min(COMMIT_MAX_PX, width * COMMIT_SHARE);
      if (allowed && (far || flicked)) {
        selectFold(start, dx, allowed, side);
        const travel = start.folding ? width : width + PAGE_GAP_PX;
        settleTo(start, turn === 'next' ? travel : -travel, dx, (frame) => {
          // The strip stays where it is, showing the neighbour, until the
          // frame shows the new page and calls `reset` in the same commit.
          onTurn(turn);
          if (!motionAllowed()) return clear(frame);
          // A reader that scrolled to the top while turning moved the frame:
          // keep the neighbour where the new page is about to appear.
          frame.style.setProperty('--peek-top', `${peekTop(frame)}px`);
          settle.current = {
            frame,
            turned: true,
            timer: window.setTimeout(() => {
              settle.current = null;
              clear(frame);
            }, STUCK_MS),
          };
        });
      } else {
        settleTo(start, 0, allowed ? dx : dx * RESISTED_FOLLOW, clear);
      }
    },
    onPointerCancel() {
      reset();
    },
  };

  return { handlers, reset };
}

/** Reversing through the starting point switches between fold and slide. */
function selectFold(gesture: Gesture, dx: number, allowed: boolean, side?: MushafSide) {
  const { frame, track } = gesture;
  const fromEdge = dx > 0 ? side === 'left' : side === 'right';
  if (track && allowed && fromEdge && (gesture.folding || motionAllowed())) {
    if (!gesture.folding) {
      track.style.transition = '';
      track.style.transform = '';
      frame.dataset.fold = dx > 0 ? 'next' : 'prev';
      gesture.folding = true;
    }
  } else if (gesture.folding) {
    clearFold(frame);
    gesture.folding = false;
  }
  return gesture.folding;
}

/** Physical coordinates, outside the RTL stylesheet transform. */
function drawFold(frame: HTMLElement, width: number, dx: number) {
  const direction = frame.dataset.fold === 'next' ? 1 : -1;
  const distance = Math.min(width, Math.abs(dx));
  const progress = distance / width;
  const lift = Math.min(1, progress / FOLD_LIFT);
  const hidden = width - distance;
  frame.style.setProperty(
    '--fold-front',
    direction > 0 ? `inset(0 0 0 ${distance}px)` : `inset(0 ${distance}px 0 0)`,
  );
  frame.style.setProperty(
    '--fold-clip',
    direction > 0 ? `inset(0 ${hidden}px 0 0)` : `inset(0 0 0 ${hidden}px)`,
  );
  // Centre of the gradient is the crease. Mirror both halves for previous.
  const crease = direction > 0 ? distance : width - distance;
  frame.style.setProperty(
    '--fold-transform',
    `translate3d(${crease}px, 0, 0) translateX(-50%) scaleX(${direction * 2 * FOLD_LEAD * lift})`,
  );
  frame.style.setProperty('--fold-light', String(Math.sin(progress * Math.PI)));
}

function clearFold(frame: HTMLElement) {
  delete frame.dataset.fold;
  for (const name of ['front', 'clip', 'transform', 'light', 'timing']) {
    frame.style.removeProperty(`--fold-${name}`);
  }
}

/** Back to rest, instantly. */
function clear(frame: HTMLElement): void {
  if (frame.dataset.fold) clearFold(frame);
  const track = frame.querySelector<HTMLElement>(PAGE_TRACK);
  if (track) {
    track.style.transition = '';
    track.style.transform = '';
  }
  delete frame.dataset.swiping;
  frame.style.removeProperty('--peek-top');
}

/** The page's width: how far the strip travels for one turn. */
function pageWidth(frame: HTMLElement): number {
  return frame.getBoundingClientRect().width || window.innerWidth || 360;
}

/**
 * How far down the frame a neighbour's top should sit while it slides in. The
 * reader scrolls to the top after a turn, so the neighbour is drawn where the
 * new page will then be: the current scroll offset, kept inside the frame.
 */
function peekTop(frame: HTMLElement): number {
  const most = Math.max(0, frame.getBoundingClientRect().height - 240);
  return Math.round(Math.max(0, Math.min(window.scrollY || 0, most)));
}
