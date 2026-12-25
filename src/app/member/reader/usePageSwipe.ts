import { useCallback, useRef, type PointerEvent } from 'react';
import { cssMatrix, foldLayers, foldReach, foldedStretch } from './pageFold';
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
/** A sheet falling over takes a little longer than a page sliding. */
const FOLD_SETTLE_MS = 420;
/** A page with less than this on screen is folded over its whole height. */
const FOLD_MIN_WINDOW_PX = 160;
/** Every element the fold styles from script: `clearFold` wipes them all. */
const FOLD_PART = '[data-fold-part]';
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
  /** The page as the finger found it, for the fold. */
  sheet: Sheet | null;
  /** The layers of the fold being drawn. */
  parts: FoldParts | null;
  /** Last two samples, for the flick speed. */
  lastX: number;
  lastT: number;
  speed: number;
}

/** What the fold needs to know of the page, in the frame's own pixels. */
interface Sheet {
  /** The frame's top on screen: client y minus this is a height on the page. */
  offset: number;
  height: number;
  /** The stretch of the page that is on screen. */
  top: number;
  bottom: number;
  /** Where the finger landed, and where it is now. */
  landed: number;
  row: number;
}

/**
 * The layers a fold moves (`MushafPageFrame` draws them, `pageFold.ts` says
 * where they go): the window over the uncovered side with the page beneath on
 * its stage, the window over the covered side with the back of the sheet, and
 * the shading that fades in as the sheet lifts.
 */
interface FoldParts {
  bared: HTMLElement;
  stage: HTMLElement;
  cover: HTMLElement;
  flap: HTMLElement;
  shades: HTMLElement[];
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
 * the strip stays still and the sheet folds over instead: a diagonal crease
 * that leads with the corner nearer the finger, leans with the finger's path
 * and straightens at the spine (`pageFold.ts` holds the geometry). Both moves
 * only ever change transforms and opacity on layers that are already drawn.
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
  const settle = useRef<{
    timer: number;
    frame: HTMLElement;
    turned: boolean;
    /** Stops the fold being redrawn frame by frame. */
    halt?: () => void;
  } | null>(null);

  /**
   * Back to rest, instantly. Answers whether a swipe had just turned the page
   * and was waiting for the frame to show it.
   */
  const reset = useCallback((): boolean => {
    const pending = settle.current;
    settle.current = null;
    if (pending) {
      window.clearTimeout(pending.timer);
      pending.halt?.();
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
    let halt: (() => void) | undefined;
    if (gesture.folding) {
      // The crease is worked out afresh for every frame: its lean changes as
      // it travels, which no CSS transition between two shapes would follow.
      const began = performance.now();
      let queued = 0;
      const step = () => {
        const t = Math.min(1, (performance.now() - began) / duration);
        drawFold(gesture, from + (offset - from) * easeOut(t));
        queued = t < 1 ? window.requestAnimationFrame(step) : 0;
      };
      queued = window.requestAnimationFrame(step);
      halt = () => window.cancelAnimationFrame(queued);
    } else {
      track.style.transition = `transform ${duration}ms ${SETTLE_EASING}`;
      track.style.transform = offset === 0 ? '' : `translate3d(${offset}px, 0, 0)`;
    }
    settle.current = {
      frame,
      turned: false,
      ...(halt && { halt }),
      timer: window.setTimeout(() => {
        settle.current = null;
        // A browser that skipped frames still ends on the finished fold.
        halt?.();
        if (gesture.folding) drawFold(gesture, offset);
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
        sheet: null,
        parts: null,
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
        const peek = peekTop(start.frame);
        start.frame.style.setProperty('--peek-top', `${peek}px`);
        start.sheet = sheetOf(start.frame, start.y);
      }
      if (start.sheet) start.sheet.row = event.clientY - start.sheet.offset;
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
        drawFold(start, dx);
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
  const { frame, track, sheet } = gesture;
  const fromEdge = dx > 0 ? side === 'left' : side === 'right';
  if (track && sheet && allowed && fromEdge && (gesture.folding || motionAllowed())) {
    if (!gesture.folding) {
      const turn: PageTurn = dx > 0 ? 'next' : 'prev';
      // Without its layers there is no fold to draw: the page slides.
      const parts = foldPartsOf(frame, turn);
      if (!parts) return false;
      track.style.transition = '';
      track.style.transform = '';
      frame.dataset.fold = turn;
      layOutFold(parts, gesture.width, sheet);
      gesture.parts = parts;
      gesture.folding = true;
    }
  } else if (gesture.folding) {
    clearFold(frame);
    gesture.parts = null;
    gesture.folding = false;
  }
  return gesture.folding;
}

function foldPartsOf(frame: HTMLElement, turn: PageTurn): FoldParts | null {
  const bared = frame.querySelector<HTMLElement>(`[data-fold-window="${turn}"]`);
  const stage = bared?.querySelector<HTMLElement>('[data-fold-stage]');
  const cover = frame.querySelector<HTMLElement>('[data-page-fold]');
  const flap = cover?.querySelector<HTMLElement>('[data-fold-flap]');
  if (!bared || !stage || !cover || !flap) return null;
  return {
    bared,
    stage,
    cover,
    flap,
    shades: [
      ...bared.querySelectorAll<HTMLElement>('[data-fold-shade]'),
      ...cover.querySelectorAll<HTMLElement>('[data-fold-shade]'),
    ],
  };
}

/** The part of the page the fold reads, as `pageFold.ts` wants it. */
const foldGesture = (width: number, sheet: Sheet, travel: number) => ({
  width,
  height: sheet.height,
  top: sheet.top,
  bottom: sheet.bottom,
  travel: Math.min(width, Math.abs(travel)),
  landed: sheet.landed,
  row: sheet.row,
});

/**
 * Size the fold's layers once, as the fold begins: none of it changes while
 * the finger moves. Sizes and origins are set from script, in physical
 * pixels, so the right-to-left stylesheet transform leaves them alone.
 */
function layOutFold(parts: FoldParts, width: number, sheet: Sheet) {
  const at = foldGesture(width, sheet, 0);
  const reach = foldReach(at);
  const stretch = foldedStretch(at);
  const box = (element: HTMLElement, wide: number, tall: number) => {
    element.style.width = `${wide}px`;
    element.style.height = `${tall}px`;
    element.style.transformOrigin = '0 0';
  };
  box(parts.bared, reach, 2 * reach);
  box(parts.cover, reach, 2 * reach);
  box(parts.stage, width, sheet.height);
  box(parts.flap, width, stretch.bottom - stretch.top);
}

/**
 * Draw the fold for a finger that has carried the sheet `travel` px: four
 * transforms and the strength of the shading, set on the layers themselves.
 * Nothing is repainted, so the page keeps up with the finger.
 */
function drawFold(gesture: Gesture, travel: number) {
  const { frame, width, sheet, parts } = gesture;
  if (!sheet || !parts) return;
  // The geometry is worked out for an outer edge on the left: the next page
  // of a left-hand page. Going back from a right-hand page is its mirror.
  const layers = foldLayers(
    foldGesture(width, sheet, travel),
    frame.dataset.fold === 'prev',
  );
  parts.bared.style.transform = cssMatrix(layers.bared);
  parts.stage.style.transform = cssMatrix(layers.stage);
  parts.cover.style.transform = cssMatrix(layers.cover);
  parts.flap.style.transform = cssMatrix(layers.flap);
  const light = String(Math.round(layers.lift * 1000) / 1000);
  for (const shade of parts.shades) shade.style.opacity = light;
}

function clearFold(frame: HTMLElement) {
  delete frame.dataset.fold;
  for (const part of frame.querySelectorAll(FOLD_PART)) part.removeAttribute('style');
}

/** Fast at first, soft at the end: a sheet let go of. */
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Measure the page for the fold as the swipe begins. */
function sheetOf(frame: HTMLElement, touchY: number): Sheet {
  const box = frame.getBoundingClientRect();
  const screen = window.innerHeight || 640;
  const height = box.height || screen;
  let top = Math.min(height, Math.max(0, -box.top));
  let bottom = Math.min(height, Math.max(top, screen - box.top));
  if (bottom - top < FOLD_MIN_WINDOW_PX) {
    top = 0;
    bottom = height;
  }
  const row = touchY - box.top;
  return { offset: box.top, height, top, bottom, landed: row, row };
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
