import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { transformPoint, type Matrix, type Point } from '@/app/member/reader/pageFold';
import { PAGE_GAP_PX, usePageSwipe } from '@/app/member/reader/usePageSwipe';

const turn = vi.fn();
const arm = vi.fn();
function Frame({
  canNext = true,
  canPrev = true,
  side,
  layers = true,
}: {
  canNext?: boolean;
  canPrev?: boolean;
  side?: 'left' | 'right';
  layers?: boolean;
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
        {layers &&
          (['next', 'prev'] as const).map((to) => (
            <div key={to} data-fold-window={to} data-fold-part="">
              <div data-fold-stage="" data-fold-part="" />
              <div data-fold-shade="" data-fold-part="" />
            </div>
          ))}
        <div data-page-content="">page</div>
        {layers && (
          <div data-page-fold="" data-fold-part="">
            <div data-fold-flap="" data-fold-part="" />
            <div data-fold-shade="" data-fold-part="" />
          </div>
        )}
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

const part = (selector: string) => frame().querySelector<HTMLElement>(selector)!;
const parts = () => [...frame().querySelectorAll<HTMLElement>('[data-fold-part]')];
function expectRest() {
  expect(frame()).not.toHaveAttribute('data-fold');
  expect(frame()).not.toHaveAttribute('data-swiping');
  expect(frame().style.length).toBe(0);
  expect(track().style.length).toBe(0);
  for (const element of parts()) expect(element).not.toHaveAttribute('style');
}

/** A transform the hook wrote on a fold layer, read back as numbers. */
function matrixOf(element: HTMLElement): Matrix {
  const numbers = /^matrix\((.+)\)$/
    .exec(element.style.transform)?.[1]
    ?.split(', ')
    .map(Number);
  expect(numbers).toHaveLength(6);
  return numbers as unknown as Matrix;
}
/** Where the crease runs: the edge the two fold windows share. */
function crease(to: 'next' | 'prev') {
  const bared = part(`[data-fold-window="${to}"]`);
  const reach = parseFloat(bared.style.width);
  const matrix = matrixOf(bared);
  const point = (along: number): Point => transformPoint(matrix, [reach, along]);
  const [x0, y0] = point(0);
  const [x1, y1] = point(2 * reach);
  return {
    reach,
    /** Where the finger holds it. */
    middle: point(reach),
    /** How far across the page it is at a given height. */
    at: (y: number) => x0 + ((y - y0) * (x1 - x0)) / (y1 - y0),
  };
}
const shades = () => [...frame().querySelectorAll<HTMLElement>('[data-fold-shade]')];

it.each([
  ['left', 150, 'next', true],
  ['right', -150, 'prev', true],
  ['right', 150, 'next', false],
  ['left', -150, 'prev', false],
] as const)('from %s dragging %i goes %s (fold = %s)', (side, dx, direction, folds) => {
  allowMotion();
  vi.stubGlobal('innerWidth', 360);
  vi.stubGlobal('innerHeight', 700);
  render(<Frame side={side} />);
  drag(dx, 0, false);
  const other = direction === 'next' ? 'prev' : 'next';
  if (folds) {
    expect(frame()).toHaveAttribute('data-fold', direction);
    expect(track().style.transform).toBe('');
    // The sheet folds back from its outer edge: left for the next page of a
    // left-hand page, right for the page before a right-hand one. The crease
    // is under the finger.
    const [x, y] = crease(direction).middle;
    expect(x).toBeCloseTo(dx > 0 ? 150 : 360 - 150, 1);
    expect(y).toBeCloseTo(300, 1);
    // Both windows are big enough to cover the screen however they turn.
    const { reach } = crease(direction);
    expect(reach).toBeGreaterThan(Math.hypot(360, 700));
    const cover = part('[data-page-fold]');
    expect(cover.style.width).toBe(`${reach}px`);
    expect(cover.style.height).toBe(`${2 * reach}px`);
    expect(matrixOf(cover)).toHaveLength(6);
    expect(part('[data-fold-flap]').style.width).toBe('360px');
    expect(matrixOf(part('[data-fold-flap]'))).toHaveLength(6);
    // The page beneath is laid at the page's own size, and stays put.
    const stage = part(`[data-fold-window="${direction}"] [data-fold-stage]`);
    expect(stage.style.width).toBe('360px');
    expect(stage.style.height).toBe('700px');
    const there = transformPoint(
      matrixOf(part(`[data-fold-window="${direction}"]`)),
      transformPoint(matrixOf(stage), [100, 200]),
    );
    expect(there[0]).toBeCloseTo(100, 1);
    expect(there[1]).toBeCloseTo(200, 1);
    for (const shade of shades().filter((el) => el.style.length)) {
      expect(shade.style.opacity).toBe('1');
    }
    // Only the window of this turn is touched.
    expect(part(`[data-fold-window="${other}"]`)).not.toHaveAttribute('style');
  } else {
    expect(frame()).not.toHaveAttribute('data-fold');
    expect(track().style.transform).toBe(`translate3d(${dx}px, 0, 0)`);
    for (const element of parts()) expect(element).not.toHaveAttribute('style');
  }
  slow('pointerUp', 200 + dx, 300);
  expect(turn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(400);
  expect(turn).toHaveBeenCalledExactlyOnceWith(direction);
  if (folds) {
    // Nothing of the old page is left: the crease has reached the spine, top
    // to bottom, and the light is off.
    const spine = dx > 0 ? 360 : 0;
    expect(crease(direction).at(0)).toBeCloseTo(spine, 1);
    expect(crease(direction).at(700)).toBeCloseTo(spine, 1);
    expect(part('[data-page-fold] [data-fold-shade]').style.opacity).toBe('0');
  }
  vi.advanceTimersByTime(1000);
  expectRest();
  expect(turn).toHaveBeenCalledOnce();
});

it('folds on the diagonal, leading with the corner nearer the finger', () => {
  allowMotion();
  vi.stubGlobal('innerWidth', 360);
  vi.stubGlobal('innerHeight', 700);
  const creaseAt = (landedY: number) => {
    const view = render(<Frame side="left" />);
    slow('pointerDown', 100, landedY);
    slow('pointerMove', 160, landedY);
    slow('pointerMove', 220, landedY);
    // Where the crease meets the top and the bottom of the screen.
    const ends = { top: crease('next').at(0), bottom: crease('next').at(700) };
    fireEvent.pointerCancel(page(), touch);
    view.unmount();
    return ends;
  };
  const low = creaseAt(600);
  const high = creaseAt(100);
  expect(low.bottom).toBeGreaterThan(low.top + 60);
  expect(high.top).toBeGreaterThan(high.bottom + 60);
});

it('lays a short fold back frame by frame and clears it after settling', () => {
  allowMotion();
  vi.stubGlobal('innerWidth', 360);
  render(<Frame side="left" />);
  const size = () => crease('next').middle[0];
  drag(40);
  const held = size();
  expect(held).toBeCloseTo(40, 1);
  vi.advanceTimersByTime(80);
  const falling = size();
  expect(falling).toBeLessThan(held);
  expect(falling).toBeGreaterThan(0);
  expect(frame()).toHaveAttribute('data-fold', 'next');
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
  for (const element of parts()) expect(element).not.toHaveAttribute('style');
  expect(track().style.transform).toBe('translate3d(40px, 0, 0)');
  slow('pointerMove', 160, 300);
  expect(track().style.transform).toBe('');
  expect(frame()).toHaveAttribute('data-fold', 'prev');
  fireEvent.pointerCancel(page(), touch);
  expectRest();
});

it('slides instead where the frame has nothing to fold with', () => {
  allowMotion();
  render(<Frame side="left" layers={false} />);
  drag(150, 0, false);
  expect(frame()).not.toHaveAttribute('data-fold');
  expect(track().style.transform).toBe('translate3d(150px, 0, 0)');
  slow('pointerUp', 350, 300);
  vi.advanceTimersByTime(400);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
});

it.each(['reduced', 'unsupported'])('turns immediately with motion %s', (mode) => {
  vi.stubGlobal('matchMedia', mode === 'reduced' ? () => ({ matches: true }) : undefined);
  render(<Frame side="left" />);
  drag(150);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
  expectRest();
});
