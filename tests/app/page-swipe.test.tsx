import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { usePageSwipe } from '@/app/member/reader/usePageSwipe';

const turn = vi.fn();
function Frame({ canNext = true, canPrev = true }) {
  const handlers = usePageSwipe({ onTurn: turn, canNext, canPrev });
  return (
    <section {...handlers}>
      <div data-page-content="">page</div>
    </section>
  );
}
const page = () => screen.getByText('page');
const touch = { pointerType: 'touch', pointerId: 7, isPrimary: true };
function drag(dx: number, dy = 0, lift = true) {
  fireEvent.pointerDown(page(), { ...touch, clientX: 200, clientY: 300 });
  fireEvent.pointerMove(page(), {
    ...touch,
    clientX: 200 + dx / 2,
    clientY: 300 + dy / 2,
  });
  fireEvent.pointerMove(page(), { ...touch, clientX: 200 + dx, clientY: 300 + dy });
  if (lift)
    fireEvent.pointerUp(page(), { ...touch, clientX: 200 + dx, clientY: 300 + dy });
}
beforeEach(() => vi.clearAllMocks());

it('turns to the next page on a rightward drag and back on a leftward one', () => {
  render(<Frame />);
  drag(120);
  expect(turn).toHaveBeenCalledExactlyOnceWith('next');
  drag(-120);
  expect(turn).toHaveBeenLastCalledWith('prev');
});

it('follows the finger, then lets go of the page when the touch ends', () => {
  render(<Frame />);
  drag(40, 0, false);
  expect(page().style.transform).toBe('translateX(18px)');
  expect(page()).toHaveAttribute('data-swiping');
  fireEvent.pointerUp(page(), { ...touch, clientX: 240, clientY: 300 });
  expect(page().style.transform).toBe('');
  expect(page()).not.toHaveAttribute('data-swiping');
  // Forty pixels is a nudge, not a turn.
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
  expect(page().style.transform).toBe('');
});

it('resists and does not turn where the reader has no page', () => {
  render(<Frame canNext={false} />);
  drag(150, 0, false);
  expect(page().style.transform).toBe('translateX(18px)');
  fireEvent.pointerUp(page(), { ...touch, clientX: 350, clientY: 300 });
  expect(turn).not.toHaveBeenCalled();
});
