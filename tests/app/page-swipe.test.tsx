import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PAGE_GAP_PX, usePageSwipe } from '@/app/member/reader/usePageSwipe';

const turn = vi.fn();
const arm = vi.fn();
function Frame({
  canNext = true,
  canPrev = true,
  side,
}: {
  canNext?: boolean;
  canPrev?: boolean;
  side?: 'left' | 'right';
}) {
  const swipe = usePageSwipe({
    onTurn: turn,
    canNext,
    canPrev,
    onArm: arm,
    ...(side && { side }),
  });
  return (
    <section data-testid="frame" {...swipe.handlers}>
      <div data-page-track="">
        <div data-page-content="">page</div>
      </div>
    </section>
  );
}
const page = () => screen.getByText('page');
const frame = () => screen.getByTestId('frame');
const track = () => page().parentElement!;
const touch = { pointerType: 'touch', pointerId: 7, isPrimary: true };
// A slow, steady finger: each event a tenth of a second after the last, so a
// busy test machine can never make a short drag look like a flick.
let clock = 0;
function slow(type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number, y: number) {
  const event = createEvent[type](page(), { ...touch, clientX: x, clientY: y });
  Object.defineProperty(event, 'timeStamp', { value: (clock += 100) });
  fireEvent(page(), event);
}
function drag(dx: number, dy = 0, lift = true) {
  slow('pointerDown', 200, 300);
  slow('pointerMove', 200 + dx / 2, 300 + dy / 2);
  slow('pointerMove', 200 + dx, 300 + dy);
  if (lift) slow('pointerUp', 200 + dx, 300 + dy);
}
/** One pointer event at a chosen moment, for gestures where speed matters. */
function at(ms: number, type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number) {
  const event = createEvent[type](page(), { ...touch, clientX: x, clientY: 300 });
  Object.defineProperty(event, 'timeStamp', { value: ms });
  fireEvent(page(), event);
}
/** A browser where motion is allowed: the strip slides instead of jumping. */
function allowMotion() {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
}
beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('turns to the next page on a rightward drag and back on a leftward one', () => {
  render(<Frame />);
  drag(120);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
  drag(-120);
  expect(turn).toHaveBeenLastCalledWith('prev');
});

it('follows the finger one to one, then lets go when the touch ends', () => {
  render(<Frame />);
  drag(40, 0, false);
  expect(track().style.transform).toBe('translate3d(40px, 0, 0)');
  expect(frame()).toHaveAttribute('data-swiping');
  slow('pointerUp', 240, 300);
  expect(track().style.transform).toBe('');
  expect(frame()).not.toHaveAttribute('data-swiping');
  // Forty pixels is a nudge, not a turn.
  expect(turn).not.toHaveBeenCalled();
});

it('asks for the neighbouring pages as soon as a finger lands', () => {
  render(<Frame />);
  fireEvent.pointerDown(page(), { ...touch, clientX: 200, clientY: 300 });
  expect(arm).toHaveBeenCalledOnce();
});

it('turns on a quick flick that covers little ground', () => {
  render(<Frame />);
  at(1000, 'pointerDown', 200);
  at(1016, 'pointerMove', 216);
  at(1032, 'pointerMove', 240);
  at(1040, 'pointerUp', 240);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
});

it('does not turn when the same short drag is slow, or rests before lifting', () => {
  render(<Frame />);
  at(1000, 'pointerDown', 200);
  at(1200, 'pointerMove', 216);
  at(1400, 'pointerMove', 240);
  at(1410, 'pointerUp', 240);
  // Fast, but the finger then stayed put: a look at the next page, not a turn.
  at(2000, 'pointerDown', 200);
  at(2016, 'pointerMove', 216);
  at(2032, 'pointerMove', 240);
  at(2400, 'pointerUp', 240);
  expect(turn).not.toHaveBeenCalled();
});

it('slides the rest of the way, turns, and waits for the new page', () => {
  allowMotion();
  render(<Frame />);
  drag(150);
  // The strip is on its way to a full page width; nothing has turned yet.
  expect(track().style.transition).toMatch(/^transform \d+ms/);
  expect(track().style.transform).toBe(
    `translate3d(${window.innerWidth + PAGE_GAP_PX}px, 0, 0)`,
  );
  expect(turn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(300);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
  // It stays on the neighbour until the frame shows the page (`reset`)…
  expect(track().style.transform).toBe(
    `translate3d(${window.innerWidth + PAGE_GAP_PX}px, 0, 0)`,
  );
  // …and gives up by itself if no page ever comes.
  vi.advanceTimersByTime(1000);
  expect(track().style.transform).toBe('');
  expect(frame()).not.toHaveAttribute('data-swiping');
});

it('slides back when the drag was too short to turn', () => {
  allowMotion();
  render(<Frame />);
  drag(40);
  expect(track().style.transition).toMatch(/^transform \d+ms/);
  expect(track().style.transform).toBe('');
  expect(frame()).toHaveAttribute('data-swiping');
  vi.advanceTimersByTime(300);
  expect(track().style.transition).toBe('');
  expect(frame()).not.toHaveAttribute('data-swiping');
  expect(turn).not.toHaveBeenCalled();
});

it('drops a slide in progress when a new touch lands', () => {
  allowMotion();
  render(<Frame />);
  drag(150);
  fireEvent.pointerDown(page(), { ...touch, clientX: 200, clientY: 300 });
  expect(track().style.transform).toBe('');
  vi.advanceTimersByTime(2000);
  expect(turn).not.toHaveBeenCalled();
});

it.each([
  ['a vertical scroll', () => drag(30, 200)],
  ['a diagonal drag', () => drag(100, 90)],
  [
    'a mouse drag',
    () => {
      const mouse = { pointerType: 'mouse', pointerId: 1, isPrimary: true, clientY: 300 };
      fireEvent.pointerDown(page(), { ...mouse, clientX: 200 });
      fireEvent.pointerMove(page(), { ...mouse, clientX: 330 });
      fireEvent.pointerUp(page(), { ...mouse, clientX: 330 });
    },
  ],
  [
    'a cancelled touch',
    () => {
      drag(120, 0, false);
      fireEvent.pointerCancel(page(), touch);
      fireEvent.pointerUp(page(), { ...touch, clientX: 320, clientY: 300 });
    },
  ],
])('ignores %s', (_, gesture) => {
  render(<Frame />);
  gesture();
  expect(turn).not.toHaveBeenCalled();
  expect(track().style.transform).toBe('');
});

it('resists and does not turn where the reader has no page', () => {
  render(<Frame canNext={false} />);
  drag(150, 0, false);
  expect(track().style.transform).toBe('translate3d(21px, 0, 0)');
  fireEvent.pointerUp(page(), { ...touch, clientX: 350, clientY: 300 });
  expect(turn).not.toHaveBeenCalled();
});

function expectRest() {
  expect(frame()).not.toHaveAttribute('data-fold');
  expect(frame()).not.toHaveAttribute('data-swiping');
  expect(frame().style.length).toBe(0);
  expect(track().style.length).toBe(0);
}

it.each([
  ['left', 150, 'next', true],
  ['right', -150, 'prev', true],
  ['right', 150, 'next', false],
  ['left', -150, 'prev', false],
] as const)('from %s dragging %i goes %s (fold = %s)', (side, dx, direction, fold) => {
  allowMotion();
  vi.stubGlobal('innerWidth', 360);
  render(<Frame side={side} />);
  drag(dx, 0, false);
  if (fold) {
    expect(frame()).toHaveAttribute('data-fold', direction);
    expect(track().style.transform).toBe('');
    expect(frame().style.getPropertyValue('--fold-transform')).toContain(
      dx > 0 ? 'translate3d(150px' : 'translate3d(210px',
    );
    expect(frame().style.getPropertyValue('--fold-clip')).toBe(
      dx > 0 ? 'inset(0 210px 0 0)' : 'inset(0 0 0 210px)',
    );
  } else {
    expect(frame()).not.toHaveAttribute('data-fold');
    expect(track().style.transform).toBe(`translate3d(${dx}px, 0, 0)`);
  }
  slow('pointerUp', 200 + dx, 300);
  expect(turn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(400);
  expect(turn).toHaveBeenCalledExactlyOnceWith(direction);
  if (fold) {
    expect(frame().style.getPropertyValue('--fold-clip')).toBe(
      dx > 0 ? 'inset(0 0px 0 0)' : 'inset(0 0 0 0px)',
    );
  }
  vi.advanceTimersByTime(1000);
  expectRest();
  expect(turn).toHaveBeenCalledOnce();
});

it('lays a short fold back and clears the crease after settling', () => {
  allowMotion();
  render(<Frame side="left" />);
  drag(40);
  expect(frame().style.getPropertyValue('--fold-timing')).toMatch(/^\d+ms/);
  expect(frame().style.getPropertyValue('--fold-front')).toBe('inset(0 0 0 0px)');
  vi.advanceTimersByTime(400);
  expectRest();
  expect(turn).not.toHaveBeenCalled();
});

it('switches from fold to slide and back before cancellation', () => {
  allowMotion();
  render(<Frame side="right" />);
  drag(-60, 0, false);
  expect(frame()).toHaveAttribute('data-fold', 'prev');
  slow('pointerMove', 240, 300);
  expect(frame()).not.toHaveAttribute('data-fold');
  expect(track().style.transform).toBe('translate3d(40px, 0, 0)');
  slow('pointerMove', 160, 300);
  expect(track().style.transform).toBe('');
  fireEvent.pointerCancel(page(), touch);
  expectRest();
});

it.each(['reduced', 'unsupported'])('turns immediately with motion %s', (mode) => {
  vi.stubGlobal('matchMedia', mode === 'reduced' ? () => ({ matches: true }) : undefined);
  render(<Frame side="left" />);
  drag(150);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
  expectRest();
});
